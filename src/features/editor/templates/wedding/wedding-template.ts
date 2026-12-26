import { createBlockNode } from '@ui-builder/core/library'
import type { BlockTemplateNode } from '@ui-builder/core/layout'
import type { BuilderPage } from '@ui-builder/project-preset'
import { validateLayout } from '@ui-builder/project-preset/layout'
import { editorExtensions } from '../../builder-extensions'
import { frame, group, heading, paragraph, picture, sectionLink } from '../starter-layout'

const jasmine = '/library/wedding/illustrated-rings.webp'
const reception = '/library/wedding/illustrated-pavilion.webp'
const cream = '#fbf2df'
const linen = '#f1e7d2'
const pine = '#243b30'
const moss = '#40574b'
const copper = '#8a5037'
const gold = '#f6ce92'
const serif =
  'font-family: Georgia, serif; font-weight: 400; line-height: 1.04; letter-spacing: -0.05em'

function label(text: string, color = copper) {
  return paragraph(text, {
    base: { textColor: color, fontSize: 12, fontWeight: 700, customCss: 'letter-spacing: 0.14em' },
  })
}

function weddingNav() {
  return group(
    'Navigasi undangan',
    [
      paragraph('L · R', {
        base: {
          fontSize: 23,
          fontWeight: 700,
          textColor: pine,
          customCss: 'font-family: Georgia, serif; margin-inline-end: auto',
        },
      }),
      group(
        'Bagian undangan',
        [
          sectionLink(
            'Acara',
            'wedding-acara',
            { base: { textColor: pine, fontSize: 13 } },
            'text',
          ),
          sectionLink(
            'Galeri',
            'wedding-galeri',
            { base: { textColor: pine, fontSize: 13 } },
            'text',
          ),
          sectionLink(
            'RSVP',
            'wedding-kehadiran',
            { base: { textColor: pine, fontSize: 13 } },
            'text',
          ),
        ],
        { layout: 'inline', gap: 4 },
      ),
    ],
    { landmark: 'nav', layout: 'inline', padding: 12, gap: 8 },
    frame('border-bottom: 1px solid #ded5bf', 'padding-inline: 0'),
  )
}

function weddingCover() {
  return group(
    'Sampul undangan',
    [
      group(
        'Undangan Laras dan Reza',
        [
          label('UNDANGAN PERNIKAHAN', gold),
          heading('Laras & Reza', 'h1', {
            base: {
              fontSize: 80,
              textColor: cream,
              customCss: serif,
              motion: { preset: 'rise', duration: 820, delay: 100 },
            },
            mobile: { fontSize: 49 },
          }),
          paragraph('Sabtu, 24 Juni 2028 · Jakarta', {
            base: { textColor: '#ffe7b7', fontWeight: 600, fontSize: 16 },
          }),
          paragraph(
            'Dengan sukacita, kami mengundang Bapak, Ibu, dan sahabat untuk merayakan hari pernikahan kami.',
            {
              base: {
                textColor: '#eeeddf',
                fontSize: 16,
                customCss: 'line-height: 1.6; max-width: 39ch',
              },
              mobile: { fontSize: 15 },
            },
          ),
          {
            type: 'wedding/music',
            name: 'Musik pengiring',
            props: { text: 'Musik pengiring' },
            style: { base: { textColor: cream } },
          },
        ],
        { gap: 15 },
        { base: { customCss: 'align-self: center' } },
      ),
      {
        name: 'Wedding entrance',
        type: 'wedding/entrance',
        props: { text: 'Buka undangan' },
        style: { base: { customCss: 'align-self: center' } },
      },
    ],
    {
      landmark: 'section',
      sectionAnchor: 'wedding-cover',
      layout: 'row',
      stackOnMobile: true,
      matchRowHeights: true,
      background: pine,
      padding: 33,
      gap: 35,
    },
    frame(
      'border-radius: 8px; background-image: radial-gradient(ellipse at 15% 10%, #4b6048, #243b30 48%, #192e25)',
      'padding: 17px; gap: 18px',
    ),
  )
}

function coupleIntro() {
  return group(
    'Salam dan perkenalan',
    [
      group(
        'Salam undangan',
        [
          label('DARI KAMI BERDUA'),
          heading('Assalamu’alaikum warahmatullahi wabarakatuh', 'h2', {
            base: { textColor: pine, fontSize: 41, customCss: serif },
            mobile: { fontSize: 32 },
          }),
          paragraph(
            'Dengan memohon rahmat dan rida Allah SWT, kami bermaksud menyelenggarakan pernikahan kami.',
            {
              base: {
                textColor: moss,
                fontSize: 16,
                customCss: 'max-width: 39ch; line-height: 1.64',
              },
            },
          ),
        ],
        { gap: 14 },
      ),
      group(
        'Nama kedua mempelai',
        [
          group(
            'Mempelai perempuan',
            [
              heading('Laras Aulia', 'h3', {
                base: { textColor: pine, fontSize: 34, customCss: serif },
                mobile: { fontSize: 27 },
              }),
              paragraph('Putri Bapak Damar dan Ibu Ratih', {
                base: { textColor: moss, fontSize: 15 },
              }),
            ],
            { gap: 6 },
            { base: { customCss: 'border-top: 1px solid #d5c6a7; padding-block: 11px' } },
          ),
          group(
            'Mempelai laki-laki',
            [
              heading('Reza Pratama', 'h3', {
                base: { textColor: pine, fontSize: 34, customCss: serif },
                mobile: { fontSize: 27 },
              }),
              paragraph('Putra Bapak Arif dan Ibu Maya', {
                base: { textColor: moss, fontSize: 15 },
              }),
            ],
            { gap: 6 },
            { base: { customCss: 'border-top: 1px solid #d5c6a7; padding-block: 11px' } },
          ),
        ],
        { gap: 13 },
      ),
    ],
    {
      landmark: 'section',
      sectionAnchor: 'wedding-salam',
      layout: 'row',
      stackOnMobile: true,
      background: cream,
      padding: 26,
      gap: 28,
    },
    frame('margin-block: 14px; border-radius: 7px', 'padding: 18px'),
  )
}

function ceremony() {
  const events = [
    {
      title: 'Akad nikah',
      hours: '09.00–10.00 WIB',
      note: 'Kami mengundang tamu untuk hadir 15 menit sebelum akad dimulai.',
    },
    {
      title: 'Resepsi',
      hours: '11.00–14.00 WIB',
      note: 'Ramah tamah, makan siang, dan foto bersama kedua mempelai.',
    },
  ]
  return group(
    'Akad dan resepsi',
    [
      group(
        'Jadwal dan hitung mundur',
        [
          label('SABTU · 24 JUNI 2028', gold),
          heading('Akad & resepsi', 'h2', {
            base: { textColor: cream, fontSize: 51, customCss: serif },
            mobile: { fontSize: 38 },
          }),
          {
            type: 'countdown',
            name: 'Hitung mundur',
            props: {
              text: 'Menuju hari bahagia',
              countdownEnd: '2028-06-24T09:00:00+07:00',
              description: 'Hari bahagia telah tiba',
            },
            style: { base: { textColor: cream } },
          },
        ],
        { gap: 12 },
      ),
      group(
        'Rangkaian acara',
        events.map(({ title, hours, note }) =>
          group(
            title,
            [
              label(hours, '#794127'),
              heading(title, 'h3', { base: { textColor: pine, fontSize: 32, customCss: serif } }),
              paragraph(note, {
                base: { fontSize: 15, textColor: moss, customCss: 'line-height: 1.5' },
              }),
            ],
            { background: cream, padding: 18, gap: 8 },
            { base: { customCss: 'border-radius: 5px' } },
          ),
        ),
        {
          layout: 'row',
          stackOnMobile: true,
          matchRowHeights: true,
          gap: 12,
        },
      ),
      group(
        'Lokasi dan arah',
        [
          paragraph('Lokasi contoh · Jakarta, Indonesia', { base: { textColor: cream } }),
          {
            type: 'button',
            name: 'Peta lokasi',
            props: {
              text: 'Lihat peta',
              action: {
                kind: 'url',
                target: 'https://www.google.com/maps/search/?api=1&query=Jakarta',
              },
            },
            style: { base: { fill: gold, textColor: pine, customCss: 'border-radius: 99px' } },
          },
        ],
        { layout: 'inline', gap: 13 },
        { base: { customCss: 'border-top: 1px solid #658073; padding-top: 12px' } },
      ),
    ],
    { landmark: 'section', sectionAnchor: 'wedding-acara', background: pine, padding: 25, gap: 19 },
    frame('border-radius: 7px', 'padding: 17px'),
  )
}

function weddingGallery() {
  return group(
    'Galeri dan cerita',
    [
      group(
        'Kenangan kami',
        [
          heading('Galeri', 'h2', {
            base: { textColor: pine, fontSize: 50, customCss: serif },
            mobile: { fontSize: 38 },
          }),
          paragraph(
            'Kami bertemu di sebuah toko buku kecil. Dari obrolan tentang buku, kami mulai berbagi cerita dan merencanakan hari ini bersama.',
            {
              base: {
                textColor: moss,
                fontSize: 17,
                customCss: 'max-width: 43ch; line-height: 1.6',
              },
              mobile: { fontSize: 15 },
            },
          ),
        ],
        { gap: 13 },
      ),
      group(
        'Galeri ilustrasi',
        [
          group(
            'Melati dan cincin',
            [
              picture(
                'Detail cincin',
                jasmine,
                'Ilustrasi dua cincin emas dikelilingi bunga melati',
                'square',
                { base: { customCss: 'border-radius: 6px; overflow: hidden' } },
              ),
              paragraph('Melati dan cincin', {
                base: { textColor: copper, fontWeight: 600, fontSize: 13 },
              }),
            ],
            { gap: 7 },
          ),
          group(
            'Suasana resepsi',
            [
              picture(
                'Dekorasi resepsi',
                reception,
                'Ilustrasi pendopo resepsi dengan lentera dan bunga melati',
                'square',
                { base: { customCss: 'border-radius: 6px; overflow: hidden' } },
              ),
              paragraph('Pendopo di bawah cahaya bulan', {
                base: { textColor: copper, fontWeight: 600, fontSize: 13 },
              }),
            ],
            { gap: 7 },
          ),
        ],
        { text: 'Galeri ilustrasi pernikahan', layout: 'carousel', carouselColumns: 1, gap: 15 },
      ),
    ],
    {
      landmark: 'section',
      sectionAnchor: 'wedding-galeri',
      background: cream,
      padding: 24,
      gap: 19,
    },
    frame('border-radius: 7px; margin-block: 14px; max-width: 49rem', 'padding: 16px'),
  )
}

function weddingStory() {
  const moments = [
    [
      '2023 · Pertemuan pertama',
      'Kami berkenalan di sebuah toko buku kecil di Jakarta. Satu rekomendasi buku berubah menjadi percakapan sepanjang sore.',
    ],
    [
      '2026 · Melamar',
      'Di taman tempat kami biasa berjalan bersama keluarga, Reza meminta Laras untuk memulai bab baru bersama.',
    ],
    [
      '2028 · Hari pernikahan',
      'Kini kami mengundang keluarga dan sahabat untuk menjadi bagian dari hari yang sudah lama kami nantikan.',
    ],
  ]

  return group(
    'Perjalanan kami',
    [
      label('TIGA KENANGAN'),
      heading('Perjalanan kami', 'h2', {
        base: { textColor: pine, fontSize: 49, customCss: serif },
        mobile: { fontSize: 37 },
      }),
      ...moments.map(([text, description]) => ({
        name: text,
        type: 'accordion' as const,
        props: { text, description },
      })),
    ],
    {
      landmark: 'section',
      sectionAnchor: 'wedding-cerita',
      background: linen,
      padding: 24,
      gap: 13,
    },
    frame('border-radius: 7px; margin-block: 14px; max-width: 49rem', 'padding: 16px'),
  )
}

function weddingRSVP() {
  return group(
    'Kehadiran dan ucapan',
    [
      group(
        'Pesan untuk tamu',
        [
          label('KONFIRMASI KEHADIRAN'),
          heading('Sampai bertemu di hari bahagia kami.', 'h2', {
            base: { textColor: pine, fontSize: 45, customCss: serif },
            mobile: { fontSize: 35 },
          }),
          paragraph(
            'Terima kasih atas doa dan kehadiran Anda. Kami menantikan kesempatan untuk merayakan hari ini bersama.',
            { base: { textColor: moss, fontSize: 17 } },
          ),
          paragraph('Dengan kasih, Laras & Reza', {
            base: { textColor: copper, fontWeight: 700, fontSize: 15 },
          }),
        ],
        { gap: 12 },
      ),
      group(
        'Formulir tamu',
        [
          {
            name: 'Ucapan',
            type: 'contactForm',
            props: {
              text: 'Kehadiran & ucapan',
              contactLanguage: 'id',
              description: 'Tulis konfirmasi kehadiran, doa, atau ucapan untuk kedua mempelai.',
            },
          },
        ],
        { background: '#fffaf0', padding: 13 },
        { base: { customCss: 'border: 1px solid #d5c6a7; border-radius: 7px' } },
      ),
    ],
    {
      landmark: 'section',
      sectionAnchor: 'wedding-kehadiran',
      layout: 'row',
      stackOnMobile: true,
      matchRowHeights: true,
      background: linen,
      padding: 24,
      gap: 21,
    },
    frame('border-radius: 7px; margin-block: 14px', 'padding: 16px'),
  )
}

export function createWeddingPage(): BuilderPage {
  const sections: BlockTemplateNode[] = [
    weddingNav(),
    weddingCover(),
    coupleIntro(),
    ceremony(),
    weddingStory(),
    weddingGallery(),
    weddingRSVP(),
    group(
      'Penutup undangan',
      [
        paragraph('Laras & Reza · 24 Juni 2028', {
          base: { textColor: pine, textAlign: 'center', fontWeight: 700, fontSize: 14 },
        }),
      ],
      { landmark: 'footer', padding: 20 },
      frame('border-top: 1px solid #ded5be'),
    ),
  ]

  const nodes = sections.map((section) => {
    const node = createBlockNode(
      section,
      () => crypto.randomUUID(),
      (input) => validateLayout(input, true, editorExtensions),
    )
    if (!node) {
      throw new Error(`Invalid wedding section: ${section.name}`)
    }

    return node
  })

  return { version: 1, id: 'home', name: 'Undangan', slug: 'undangan', nodes }
}
