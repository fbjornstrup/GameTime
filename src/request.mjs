// A request that is never answered is given up on, so nobody is left watching a spinner: the signal ends
// when the caller's own signal does, or after `milliseconds`, whichever comes first. A browser without
// the means gets the caller's signal as it is.
export function within(milliseconds, signal) {
  if (typeof AbortSignal?.timeout !== "function" || typeof AbortSignal.any !== "function") return signal;
  return AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(milliseconds)]);
}

// Whether a request failed because its time ran out, not because it was called off.
export function ranOut(issue) {
  return issue?.name === "TimeoutError";
}
