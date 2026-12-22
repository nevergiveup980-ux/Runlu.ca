# Legacy PULSE All Time repair

This is separate from the Global Footprint dashboard and its daily D1 archive. It fixes the original PULSE overview’s single Cloudflare query extending from the configured history epoch through now. The live settings probe for the analytics dataset observed a single-query bound shorter than that range.

- Query dataset settings, clamp beyond retention with a visible actual start date, and use contiguous half-open windows no larger than the provider limit or 60 days.
- Return no total if any planned slice fails, looks truncated or lacks required metadata. Combine matching dimensions before the original analytics code applies its existing paths and page-name policies. Sampled results are clearly labeled estimates.
- Keep the original overview and other endpoints; use the same exact-host and bot filters, response structure, internal /flooring convention and source.
- For the private Worker build only, check the exact legacy source SHA-256, apply `stageLegacyLifetime` to the original bundled module, and use that as the original module passed into `makePulseWorker`. Do not commit the deployment environment, auth identifiers, DB data or token. Leave the active GF capture cadence and public web output untouched.
- Test with `node --test .github/internal/pulse/global-footprint/legacy-lifetime.test.mjs`. A deliberate owner-only live check is still required before declaring the legacy route fixed in production.
