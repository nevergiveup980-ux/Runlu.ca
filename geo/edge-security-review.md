# GEO-005D — edge security review checklist
No Cloudflare account connector is available in this session. Live settings are unverified.
Read-only review requested: zone security events (aggregate only), bot protection status, existing WAF and rate limits, cache behavior, verified crawler handling, private-resource authentication, and current plan limits.
Do not add blanket user-agent allowlists, disable WAF, expose logs, change DNS, or enable paid features. Do not probe private endpoints or load test production.
Offline finding: Python robotparser evaluates matching rules in order; specific disallows precede broad allow in the candidate policy to avoid ambiguity. This is not a runtime access control.
