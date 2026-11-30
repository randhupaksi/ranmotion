import type { Copy } from './types'

export type ModuleSummary = {
  number: number
  title: Copy
  description: Copy
  topics: string
}

export type LessonSummary = {
  id: string
  module: number
  title: Copy
  description: Copy
  minutes: number
  concept: string
  format?: 'concept'
}

// Keep this compact shell index aligned with the full curriculum; curriculum.test.ts checks it.
export const modules: ModuleSummary[] = [
  {
    number: 0,
    title: {
      id: 'Pahami dasar animasi',
      en: 'Learn animation basics',
    },
    description: {
      id: 'Siapkan cara berpikir dan kenali ruang praktikmu.',
      en: 'Build your mental model and find your way around the playground.',
    },
    topics: 'GSAP · visual study · playground · selector',
  },
  {
    number: 1,
    title: {
      id: 'Animasi pertamamu',
      en: 'Your first animation',
    },
    description: {
      id: 'Hubungkan keadaan awal, tujuan, dan waktu.',
      en: 'Connect a starting state, a destination, and time.',
    },
    topics: 'transform · to · from · set',
  },
  {
    number: 2,
    title: {
      id: 'Atur ritme animasi',
      en: 'Shape animation timing',
    },
    description: {
      id: 'Animasi yang sama dapat terasa sangat berbeda.',
      en: 'The same animation can feel completely different.',
    },
    topics: 'easing · delay · repeat',
  },
  {
    number: 3,
    title: {
      id: 'Rangkai sebuah cerita',
      en: 'Sequence a little story',
    },
    description: {
      id: 'Atur urutan, overlap, dan ritme beberapa elemen.',
      en: 'Arrange order, overlap, and rhythm across elements.',
    },
    topics: 'timeline · position · label · stagger',
  },
  {
    number: 4,
    title: {
      id: 'Animasi interaktif',
      en: 'Interactive animation',
    },
    description: {
      id: 'Beri umpan balik pada klik, hover, dan fokus.',
      en: 'Respond to clicks, hovering, and keyboard focus.',
    },
    topics: 'event · play · reverse',
  },
  {
    number: 5,
    title: {
      id: 'Ikuti alur scroll',
      en: 'Move with the scroll',
    },
    description: {
      id: 'Bedakan pemicu scroll dengan progres scroll.',
      en: 'Understand scroll as a trigger and as a playhead.',
    },
    topics: 'ScrollTrigger · scrub · pin',
  },
  {
    number: 6,
    title: {
      id: 'Eksplorasi bentuk dan jalur SVG',
      en: 'Explore SVG shapes and paths',
    },
    description: {
      id: 'Kenali koordinat SVG, garis, dan MotionPath.',
      en: 'Explore SVG coordinates, strokes, and MotionPath.',
    },
    topics: 'attr · stroke · MotionPath',
  },
  {
    number: 7,
    title: {
      id: 'Animasi yang siap dipakai',
      en: 'Animation ready for real interfaces',
    },
    description: {
      id: 'Sesuaikan ukuran, hormati preferensi, dan rapikan lifecycle.',
      en: 'Adapt to sizes, respect preferences, and clean up lifecycle.',
    },
    topics: 'context · matchMedia · reduced motion',
  },
  {
    number: 8,
    title: {
      id: 'Buat versi kamu',
      en: 'Make it your own',
    },
    description: {
      id: 'Gabungkan ide menjadi satu bagian halaman interaktif.',
      en: 'Bring your ideas together in an interactive page section.',
    },
    topics: 'mini project · creative practice',
  },
]

export const lessonSummaries: LessonSummary[] = [
  {
    id: 'gsap-foundations',
    module: 0,
    title: {
      id: 'Kenalan dengan GSAP, tanpa menulis kode',
      en: 'Meet GSAP, without writing code',
    },
    description: {
      id: 'Pahami apa itu GSAP dan bagaimana elemen web bisa berubah menjadi animasi. Mulai dengan mengamati dan mencoba.',
      en: 'Understand what GSAP is and how a web element becomes an animation. Start by observing and experimenting.',
    },
    minutes: 5,
    concept: 'GSAP · HTML · CSS · tween',
    format: 'concept',
  },
  {
    id: 'animation-blueprint',
    module: 0,
    title: {
      id: 'Rencanakan animasinya sebelum menulis kode',
      en: 'Plan the animation before writing code',
    },
    description: {
      id: 'Uraikan sebuah animasi menjadi target, perubahan, durasi, dan easing. Coba semuanya lewat kontrol visual.',
      en: 'Break an animation into a target, a change, a duration, and easing. Explore them with visual controls.',
    },
    minutes: 6,
    concept: 'target · property · duration · easing',
    format: 'concept',
  },
  {
    id: 'orientation',
    module: 0,
    title: {
      id: 'Satu kotak, banyak kemungkinan',
      en: 'One box, many possibilities',
    },
    description: {
      id: 'Kenali editor, preview, dan tombol pemulihan.',
      en: 'Get to know the editor, preview, and reset controls.',
    },
    minutes: 6,
    concept: 'playground',
  },
  {
    id: 'coordinates',
    module: 0,
    title: {
      id: 'Baca arah dan satuan koordinat',
      en: 'Read directions and coordinate units',
    },
    description: {
      id: 'Bedakan piksel, persentase, kanan, dan atas sebelum menambah efek.',
      en: 'Understand pixels, percentages, right, and up before adding effects.',
    },
    minutes: 8,
    concept: 'x · y · xPercent · yPercent',
  },
  {
    id: 'selectors',
    module: 0,
    title: {
      id: 'Pilih elemen yang akan dianimasikan',
      en: 'Choose what to animate',
    },
    description: {
      id: 'Hubungkan selector CSS dengan target animasi.',
      en: 'Connect CSS selectors to animation targets.',
    },
    minutes: 7,
    concept: 'target · selector',
  },
  {
    id: 'properties',
    module: 1,
    title: {
      id: 'Posisi, skala, dan transparansi',
      en: 'Position, scale, and opacity',
    },
    description: {
      id: 'Pahami properti yang paling sering dianimasikan.',
      en: 'Understand the properties you will animate most often.',
    },
    minutes: 8,
    concept: 'x · scale · opacity',
  },
  {
    id: 'to',
    module: 1,
    title: {
      id: 'Menuju keadaan baru dengan to()',
      en: 'Move to a new state with to()',
    },
    description: {
      id: 'Tentukan tujuan dan biarkan GSAP mengisi perjalanannya.',
      en: 'Set a destination and let GSAP fill in the journey.',
    },
    minutes: 8,
    concept: 'gsap.to()',
  },
  {
    id: 'from',
    module: 1,
    title: {
      id: 'Muncul dari keadaan awal',
      en: 'Reveal from a starting state',
    },
    description: {
      id: 'Gunakan from() untuk animasi masuk yang alami.',
      en: 'Use from() for a natural entrance.',
    },
    minutes: 8,
    concept: 'gsap.from()',
  },
  {
    id: 'set',
    module: 1,
    title: {
      id: 'Siapkan keadaan dengan set()',
      en: 'Set the starting state',
    },
    description: {
      id: 'Atur properti secara langsung sebelum tween berjalan.',
      en: 'Apply properties immediately before a tween.',
    },
    minutes: 7,
    concept: 'gsap.set()',
  },
  {
    id: 'from-to',
    module: 1,
    title: {
      id: 'Tentukan awal dan akhir dengan fromTo()',
      en: 'Specify both ends with fromTo()',
    },
    description: {
      id: 'Buat dua keadaan eksplisit dan lihat perbedaannya dari to() dan from().',
      en: 'Define two explicit states and compare them with to() and from().',
    },
    minutes: 10,
    concept: 'gsap.fromTo()',
  },
  {
    id: 'relative',
    module: 1,
    title: {
      id: 'Tambahkan nilai relatif',
      en: 'Use relative values',
    },
    description: {
      id: 'Pahami arti += dan pengaruh repeat tanpa menebak.',
      en: 'Understand += and repetition without guessing.',
    },
    minutes: 8,
    concept: 'relative values · +=',
  },
  {
    id: 'origin',
    module: 1,
    title: {
      id: 'Pindahkan titik tumpu rotasi',
      en: 'Move the rotation pivot',
    },
    description: {
      id: 'Ubah karakter rotasi lewat transformOrigin.',
      en: 'Change the character of a rotation with transformOrigin.',
    },
    minutes: 7,
    concept: 'transformOrigin · rotation',
  },
  {
    id: 'auto-alpha',
    module: 1,
    title: {
      id: 'Munculkan kartu dengan autoAlpha',
      en: 'Reveal cards with autoAlpha',
    },
    description: {
      id: 'Kenali hubungan opacity dan visibility.',
      en: 'Understand how opacity and visibility work together.',
    },
    minutes: 9,
    concept: 'autoAlpha · visibility',
  },
  {
    id: 'easing',
    module: 2,
    title: {
      id: 'Jarak sama, rasa berbeda',
      en: 'Same distance, different feeling',
    },
    description: {
      id: 'Bandingkan animasi linear dengan easing.',
      en: 'Compare linear animation with easing.',
    },
    minutes: 10,
    concept: 'ease',
  },
  {
    id: 'delay',
    module: 2,
    title: {
      id: 'Beri jeda sebelum animasi dimulai',
      en: 'Add a delay before the animation starts',
    },
    description: {
      id: 'Pisahkan waktu tunggu dari durasi animasi.',
      en: 'Separate the delay from the animation duration.',
    },
    minutes: 6,
    concept: 'delay',
  },
  {
    id: 'repeat',
    module: 2,
    title: {
      id: 'Ulangi dan kembali dengan yoyo',
      en: 'Repeat and return with yoyo',
    },
    description: {
      id: 'Buat pengulangan yang bisa dikendalikan.',
      en: 'Create a controlled repeating animation.',
    },
    minutes: 8,
    concept: 'repeat · yoyo',
  },
  {
    id: 'repeat-delay',
    module: 2,
    title: {
      id: 'Beri napas di antara pengulangan',
      en: 'Leave space between repeats',
    },
    description: {
      id: 'Bedakan delay awal dan repeatDelay.',
      en: 'Separate the initial delay from repeatDelay.',
    },
    minutes: 8,
    concept: 'repeatDelay · repeat · yoyo',
  },
  {
    id: 'keyframes',
    module: 2,
    title: {
      id: 'Buat beberapa pose dengan keyframes',
      en: 'Create poses with keyframes',
    },
    description: {
      id: 'Susun perubahan berurutan pada satu target.',
      en: 'Sequence changes on a single target.',
    },
    minutes: 12,
    concept: 'keyframes · array',
  },
  {
    id: 'timeline',
    module: 3,
    title: {
      id: 'Satu timeline, beberapa animasi',
      en: 'One timeline, several animations',
    },
    description: {
      id: 'Susun tween dalam urutan yang jelas.',
      en: 'Sequence tweens in a clear order.',
    },
    minutes: 10,
    concept: 'gsap.timeline()',
  },
  {
    id: 'overlap',
    module: 3,
    title: {
      id: 'Tumpuk beberapa animasi',
      en: 'Let animations overlap',
    },
    description: {
      id: 'Kenali position parameter dan waktu relatif.',
      en: 'Explore position parameters and relative timing.',
    },
    minutes: 10,
    concept: 'position · overlap',
  },
  {
    id: 'labels',
    module: 3,
    title: {
      id: 'Beri nama pada momen penting',
      en: 'Name important moments',
    },
    description: {
      id: 'Gunakan label agar timeline lebih mudah dibaca.',
      en: 'Use labels to make timelines readable.',
    },
    minutes: 8,
    concept: 'addLabel()',
  },
  {
    id: 'stagger',
    module: 3,
    title: {
      id: 'Bangun ritme dengan stagger',
      en: 'Build rhythm with stagger',
    },
    description: {
      id: 'Mulai animasi kelompok dengan selisih waktu.',
      en: 'Offset the starts of a group of animations.',
    },
    minutes: 9,
    concept: 'stagger',
  },
  {
    id: 'defaults',
    module: 3,
    title: {
      id: 'Atur nilai bersama dengan defaults',
      en: 'Share values with defaults',
    },
    description: {
      id: 'Kurangi pengulangan tanpa menghilangkan kendali tiap tween.',
      en: 'Reduce repetition while retaining control of each tween.',
    },
    minutes: 9,
    concept: 'timeline defaults',
  },
  {
    id: 'stagger-order',
    module: 3,
    title: {
      id: 'Balik arah urutan stagger',
      en: 'Reverse the stagger order',
    },
    description: {
      id: 'Gunakan objek stagger untuk mengendalikan titik mulai.',
      en: 'Use a stagger object to control where the sequence begins.',
    },
    minutes: 10,
    concept: 'stagger.each · stagger.from',
  },
  {
    id: 'speed',
    module: 3,
    title: {
      id: 'Ubah kecepatan dengan timeScale()',
      en: 'Change playback speed with timeScale()',
    },
    description: {
      id: 'Perlambat seluruh rangkaian tanpa mengubah isi tween.',
      en: 'Slow an entire sequence without editing its tweens.',
    },
    minutes: 8,
    concept: 'timeScale()',
  },
  {
    id: 'click',
    module: 4,
    title: {
      id: 'Jalankan animasi saat diklik',
      en: 'Run an animation on click',
    },
    description: {
      id: 'Hubungkan event dengan kontrol animasi.',
      en: 'Connect events to animation controls.',
    },
    minutes: 10,
    concept: 'click · restart()',
  },
  {
    id: 'hover',
    module: 4,
    title: {
      id: 'Hover yang bisa kembali',
      en: 'Hover that returns gracefully',
    },
    description: {
      id: 'Pasangkan play, reverse, dan fokus keyboard.',
      en: 'Pair play, reverse, and keyboard focus.',
    },
    minutes: 10,
    concept: 'play() · reverse()',
  },
  {
    id: 'callbacks',
    module: 4,
    title: {
      id: 'Tanggapi akhir animasi dengan callback',
      en: 'Respond to completion with a callback',
    },
    description: {
      id: 'Perbarui status ketika animasi benar-benar selesai.',
      en: 'Update status when an animation actually finishes.',
    },
    minutes: 11,
    concept: 'onComplete · callback',
  },
  {
    id: 'overwrite',
    module: 4,
    title: {
      id: 'Tangani klik berulang dengan overwrite',
      en: 'Handle repeated clicks with overwrite',
    },
    description: {
      id: 'Beri target satu instruksi aktif untuk properti yang sama.',
      en: 'Give each property one active instruction.',
    },
    minutes: 11,
    concept: 'overwrite: "auto"',
  },
  {
    id: 'utils',
    module: 4,
    title: {
      id: 'Batasi nilai dengan utils.clamp()',
      en: 'Limit values with utils.clamp()',
    },
    description: {
      id: 'Ubah input menjadi nilai yang aman untuk animasi.',
      en: 'Turn input into a bounded animation value.',
    },
    minutes: 9,
    concept: 'gsap.utils.clamp()',
  },
  {
    id: 'trigger',
    module: 5,
    title: {
      id: 'Scroll sebagai pemicu',
      en: 'Scroll as a trigger',
    },
    description: {
      id: 'Jalankan animasi ketika elemen melewati batas.',
      en: 'Start an animation when an element crosses a boundary.',
    },
    minutes: 12,
    concept: 'ScrollTrigger · start',
  },
  {
    id: 'scrub',
    module: 5,
    title: {
      id: 'Scroll sebagai playhead',
      en: 'Scroll as a playhead',
    },
    description: {
      id: 'Hubungkan posisi scroll dengan progres animasi.',
      en: 'Link scroll position to animation progress.',
    },
    minutes: 12,
    concept: 'scrub · progress',
  },
  {
    id: 'pin',
    module: 5,
    title: {
      id: 'Tahan elemen sejenak dengan pin',
      en: 'Hold an element with pin',
    },
    description: {
      id: 'Beri ruang untuk cerita tanpa mengambil alih scroll.',
      en: 'Give a story space without taking over scrolling.',
    },
    minutes: 12,
    concept: 'pin · end',
  },
  {
    id: 'scroll-timeline',
    module: 5,
    title: {
      id: 'Hubungkan satu timeline dengan scroll',
      en: 'Connect a timeline to scrolling',
    },
    description: {
      id: 'Susun dua adegan dalam satu rentang scroll.',
      en: 'Sequence two scenes in one scroll range.',
    },
    minutes: 14,
    concept: 'timeline · ScrollTrigger · scrub',
  },
  {
    id: 'svg-attributes',
    module: 6,
    title: {
      id: 'Animasikan atribut SVG',
      en: 'Animate SVG attributes',
    },
    description: {
      id: 'Ubah bentuk lingkaran dengan AttrPlugin bawaan.',
      en: 'Change a circle using the built-in AttrPlugin.',
    },
    minutes: 11,
    concept: 'attr · SVG · r · cx',
  },
  {
    id: 'svg-stroke',
    module: 6,
    title: {
      id: 'Gambar garis SVG secara bertahap',
      en: 'Draw an SVG stroke progressively',
    },
    description: {
      id: 'Pahami dasharray dan dashoffset tanpa plugin tambahan.',
      en: 'Understand dasharray and dashoffset without an extra plugin.',
    },
    minutes: 12,
    concept: 'strokeDasharray · strokeDashoffset',
  },
  {
    id: 'motion-path',
    module: 6,
    title: {
      id: 'Ikuti jalur dengan MotionPath',
      en: 'Follow a route with MotionPath',
    },
    description: {
      id: 'Gabungkan path, alignment, dan rotasi otomatis.',
      en: 'Combine a path, alignment, and automatic rotation.',
    },
    minutes: 14,
    concept: 'MotionPathPlugin · path · align',
  },
  {
    id: 'context',
    module: 7,
    title: {
      id: 'Rapikan animasi dengan context()',
      en: 'Clean up animations with context()',
    },
    description: {
      id: 'Pelajari scope dan revert sebelum memakai GSAP di komponen.',
      en: 'Learn scope and revert before using GSAP in components.',
    },
    minutes: 14,
    concept: 'gsap.context() · revert()',
  },
  {
    id: 'match-media',
    module: 7,
    title: {
      id: 'Sesuaikan animasi dengan matchMedia()',
      en: 'Adapt animation with matchMedia()',
    },
    description: {
      id: 'Buat aturan layar lebar dan ringkas yang bisa dibersihkan.',
      en: 'Create wide and compact rules with automatic cleanup.',
    },
    minutes: 13,
    concept: 'gsap.matchMedia() · conditions',
  },
  {
    id: 'reduced-motion',
    module: 7,
    title: {
      id: 'Hormati preferensi animasi pengguna',
      en: 'Respect animation preferences',
    },
    description: {
      id: 'Pertahankan informasi ketika animasi dikurangi.',
      en: 'Preserve information when motion is reduced.',
    },
    minutes: 13,
    concept: 'prefers-reduced-motion · matchMedia',
  },
  {
    id: 'project-menu',
    module: 8,
    title: {
      id: 'Mini proyek: menu kartu berurutan',
      en: 'Mini project: a staggered card menu',
    },
    description: {
      id: 'Satukan event, timeline, dan stagger dalam antarmuka kecil.',
      en: 'Combine events, a timeline, and stagger in a small interface.',
    },
    minutes: 20,
    concept: 'mini project · timeline · event',
  },
  {
    id: 'project',
    module: 8,
    title: {
      id: 'Mini proyek: sebuah motion studio',
      en: 'Mini project: a motion studio',
    },
    description: {
      id: 'Gabungkan tween, urutan, interaksi, dan scroll.',
      en: 'Combine tweens, sequences, interaction, and scrolling.',
    },
    minutes: 25,
    concept: 'mini project',
  },
]

export const totalLessonCount = lessonSummaries.length

export function nextRecommendedSummary(completed: string[], lastLesson?: string | null) {
  const completedIds = new Set(completed)
  const resume = lessonSummaries.find(lesson => lesson.id === lastLesson)
  return resume && !completedIds.has(resume.id)
    ? resume
    : (lessonSummaries.find(lesson => !completedIds.has(lesson.id)) ?? lessonSummaries[0])
}
