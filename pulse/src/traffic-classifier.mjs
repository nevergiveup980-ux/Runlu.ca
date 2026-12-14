// TI-001 E03: offline classification of normalized, trusted server-side evidence.
// No UA/IP heuristic alone can verify identity. Never pass browser-supplied claims
// as verifiedIdentity or verifiedInternal. This module is not an authenticator.
const identities = new Set(['SEARCH-BOT','AI-BOT']);
export function classifyTraffic(e) {
  const result=(category,reasons)=>({category,reasons});
  if (!e || typeof e !== 'object' || e.source !== 'HTTP_REQUEST')
    return result('UNKNOWN',['UNSUPPORTED_OR_MISSING_SOURCE']);
  const identity=identities.has(e.verifiedIdentity)?e.verifiedIdentity:null;
  const internal=e.verifiedInternal===true;
  if (internal && identity) return result('UNKNOWN',['CONFLICTING_VERIFIED_IDENTITY']);
  if (internal) return result('INTERNAL',['TRUSTED_INTERNAL_ATTESTATION']);
  if (identity) return result(identity,['TRUSTED_PROVIDER_IDENTITY']);
  // A custom block is not proof of malicious intent. Risk must be independently
  // established by a trusted security analyzer; it is not inferred from curl.
  if (e.verifiedSuspiciousBehavior===true)
    return result('SUSPICIOUS',['CORROBORATED_SECURITY_SIGNAL']);
  if (e.clientKind==='curl' || e.clientKind==='automation')
    return result('UNKNOWN',['AUTOMATION_SIGNAL','IDENTITY_UNVERIFIED']);
  if (e.browserInteractionEvidence===true && e.clientKind==='browser' &&
      e.securityAction==='none' && e.automationSignal===false)
    return result('HUMAN-LIKELY',['INTERACTION_SIGNAL','NOT_PROOF_OF_PERSON']);
  return result('UNKNOWN',['INSUFFICIENT_EVIDENCE']);
}
