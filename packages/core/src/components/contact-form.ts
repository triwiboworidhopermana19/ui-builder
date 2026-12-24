import type { Choice } from './component-field-metadata.ts'

export const contactFormCopy = {
  en: {
    title: 'Contact us',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    submit: 'Send message',
    note: 'Demo form. Messages are not sent.',
    confirmation: 'Form tested successfully. No message was sent.',
  },
  id: {
    title: 'Hubungi kami',
    name: 'Nama',
    email: 'Email',
    message: 'Pesan',
    submit: 'Kirim pesan',
    note: 'Formulir demo. Pesan tidak dikirim.',
    confirmation: 'Formulir berhasil diuji. Pesan tidak dikirim.',
  },
} satisfies Record<Choice<'contactLanguage'>, Record<string, string>>
