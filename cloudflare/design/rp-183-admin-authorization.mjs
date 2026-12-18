// RP-183 isolated authorization contract. Not wired into Worker or a live route.
// Dependencies MUST be server-owned; authenticate must verify token signature,
// issuer, audience, expiration, session status, and return an issuer-bound subject.
// lookupActiveScope must query the authoritative database on each operation.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DRAFT_ACTIONS = new Set(['submit-schedule-draft', 'edit-schedule-draft']);
const DRAFT_ROLES = new Set(['schedule-editor', 'mosque-admin']);

export async function authorizeMosqueDraft(request, action, canonicalMosqueId, dependencies) {
  // Only a draft permission can be issued; never use this function to publish.
  if (!DRAFT_ACTIONS.has(action) || typeof canonicalMosqueId !== 'string' || !UUID.test(canonicalMosqueId)) return false;
  if (!dependencies || typeof dependencies.authenticate !== 'function' || typeof dependencies.lookupActiveScope !== 'function') return false;
  try {
    const principal = await dependencies.authenticate(request);
    if (!principal || typeof principal.subjectId !== 'string' || !principal.subjectId.trim()) return false;
    // No client body, claimed role, claimed reviewer or verified flag is consulted.
    const scope = await dependencies.lookupActiveScope(principal.subjectId, canonicalMosqueId);
    return Boolean(scope && scope.subject_id === principal.subjectId &&
      scope.mosque_id === canonicalMosqueId && DRAFT_ROLES.has(scope.role) &&
      typeof scope.expires_at === 'string' && Number.isFinite(Date.parse(scope.expires_at)) &&
      Date.parse(scope.expires_at) > Date.now());
  } catch (_) {
    return false;
  }
}
