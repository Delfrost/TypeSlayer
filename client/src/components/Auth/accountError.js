export function accountError(error, fallback) {
  const details = error.response?.data;
  if (details?.code === 'GAME_SERVICES_UNAVAILABLE') {
    return 'Account services are currently unavailable. You can still play as a guest.';
  }
  return details?.error || fallback;
}
