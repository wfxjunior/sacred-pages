// Cloudflare Turnstile ("are you human?") for the email forms.
//
// The site key is public by design. While it is empty the widget is not
// rendered and no token is sent, so sign-in keeps working until the key is
// configured. The matching secret key never lives in this repository: it is
// entered in the backend's authentication settings, which is what actually
// rejects requests that arrive without a valid token.
export const TURNSTILE_SITE_KEY: string = "0x4AAAAAAG1Jr1m_NzuyR7-N";

export function humanCheckEnabled(siteKey: string = TURNSTILE_SITE_KEY): boolean {
  return siteKey.trim().length > 0;
}

/** Auth `options` fragment: carries the token only when there is one. */
export function captchaOptions(token: string | null | undefined): { captchaToken?: string } {
  return token ? { captchaToken: token } : {};
}

/** A form may submit when the check is off, or when a token has been issued. */
export function canSubmit(token: string | null, enabled: boolean = humanCheckEnabled()): boolean {
  return !enabled || Boolean(token);
}
