export function cn(
  ...inputs: Array<string | number | boolean | null | undefined>
): string {
  let out = '';
  for (let i = 0; i < inputs.length; i++) {
    const v = inputs[i];
    if (typeof v === 'string' && v) {
      out = out ? `${out} ${v}` : v;
    }
  }
  return out;
}
