use strict;
use warnings;
use IO::Socket::INET;

my ($ip, $port, $page) = @ARGV;
die "Usage: preview-server.pl IP PORT INDEX\n" unless defined $page;
open my $html, '<:raw', $page or die "Cannot read the demo page: $!\n";
my $preview = do { local $/; <$html> };
close $html;
my $server = IO::Socket::INET->new(
    LocalAddr => $ip, LocalPort => $port, Listen => 8, Proto => 'tcp', ReuseAddr => 1
) or die "Cannot start preview on $ip:$port: $!\n";
$SIG{PIPE} = 'IGNORE';
$| = 1;
print "http://$ip:$port/\n";
while (my $client = $server->accept()) {
    eval {
        local $SIG{ALRM} = sub { die "Request timeout\n" };
        alarm 3;
        my $request = '';
        while (length($request) < 4096 && $request !~ /\r?\n/) {
            my $read = sysread($client, my $chunk, 512);
            last unless $read;
            $request .= $chunk;
        }
        my $length = length($preview);
        if ($request =~ m{\A(GET|HEAD) /(?:index\.html)?(?:\?[^\s]*)? HTTP/1\.[01]\r?\n}) {
            my $head_only = $1 eq 'HEAD';
            print {$client} "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: $length\r\n",
                "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nConnection: close\r\n\r\n";
            print {$client} $preview unless $head_only;
        } else {
            print {$client} "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
        }
    };
    alarm 0;
    close $client;
}
