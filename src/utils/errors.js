// User-facing text for an error thrown by the Gemini client or a Tauri command.
export function errorText(error, t) {
    const code = error?.code;
    if (['no_key', 'timeout', 'network', 'blocked', 'no_models'].includes(code)) return t(`errors.${code}`);
    if (code === 429) return t('errors.quota');
    const message = error?.message ?? String(error);
    if (code === 401 || code === 403 || /api key not valid/i.test(message)) return t('errors.bad_key');
    if (code === 404) return t('errors.bad_model');
    return code ? `${t('errors.api')} (${code}): ${message}` : message;
}
