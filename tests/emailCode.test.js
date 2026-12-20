import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const config = readFileSync('supabase/config.toml', 'utf8')

it('requires confirmation with a six-digit code for new email accounts', () => {
  const email = config.split('[auth.email]')[1].split('[')[0]
  expect(email).toMatch(/^enable_confirmations\s*=\s*true\s*$/m)
  expect(email).toMatch(/^otp_length\s*=\s*6\s*$/m)
})

it.each(['confirmation', 'magic_link'])('sends only the OTP in the %s template', (kind) => {
  const section = config.split(`[auth.email.template.${kind}]`)[1].split('[')[0]
  const file = `supabase/templates/${kind}.html`
  expect(section).toContain(`content_path = "./${file}"`)
  const template = readFileSync(file, 'utf8')
  expect(template.match(/{{\s*\.Token\s*}}/g)).toHaveLength(1)
  expect(template).not.toMatch(/ConfirmationURL|TokenHash|href\s*=|https?:\/\//i)
})
