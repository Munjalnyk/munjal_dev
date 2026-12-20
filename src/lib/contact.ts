import { personalInfo } from '@/data'
import { toast } from '@/components/ui/Toast'
import { track } from '@/lib/analytics'

export async function copyEmail() {
  track('copy_email')
  try {
    await navigator.clipboard.writeText(personalInfo.email)
    toast('Email copied')
  } catch {
    window.location.href = `mailto:${personalInfo.email}`
  }
}

/** Download a vCard so visitors can save the contact in one tap. */
export function downloadVCard() {
  track('vcard_download', 'Munjal-Nayak.vcf')
  const [first, ...rest] = personalInfo.name.split(' ')
  const card = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${rest.join(' ')};${first};;;`,
    `FN:${personalInfo.name}`,
    `TITLE:${personalInfo.title}`,
    `EMAIL;TYPE=INTERNET:${personalInfo.email}`,
    `TEL;TYPE=CELL:${personalInfo.phone.replace(/\s+/g, '')}`,
    `URL:${personalInfo.website}`,
    `X-SOCIALPROFILE;TYPE=linkedin:${personalInfo.linkedin}`,
    'ADR;TYPE=HOME:;;;Sydney;NSW;2146;Australia',
    'END:VCARD',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([card], { type: 'text/vcard' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'Munjal-Nayak.vcf'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  toast('Contact card downloaded')
}
