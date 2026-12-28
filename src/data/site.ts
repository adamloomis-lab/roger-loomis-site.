export const site = {
  url: 'https://rogerloomis.us',
  name: 'Roger Loomis',
  description: 'Books, blog posts and honest encouragement from Roger Loomis, a pastor of nearly five decades in Jefferson, Ohio.',
  email: 'contact@adamloomis.online',
  nav: [
    { href: '/blog', label: 'Blog' },
    { href: '/books', label: 'Books' },
    { href: '/about', label: 'About' },
    { href: '/speaking', label: 'Speaking' },
    { href: '/contact', label: 'Contact' },
  ],
  social: [
    { name: 'Facebook', href: 'https://www.facebook.com/pastorrogerloomis', label: 'Roger Loomis on Facebook' },
    { name: 'Instagram', href: 'https://instagram.com/revrogerloomis', label: 'Roger Loomis on Instagram' },
    { name: 'YouTube', href: 'https://youtube.com/@RevRogerLoomis', label: 'Roger Loomis on YouTube' },
  ],
  church: {
    name: 'Hope Community Church',
    street: '573 Goodale Rd.',
    city: 'Jefferson',
    state: 'OH',
    zip: '44047',
    url: 'https://hopejefferson.com',
    map: 'https://www.google.com/maps/search/?api=1&query=Hope+Community+Church+573+Goodale+Rd+Jefferson+OH+44047',
  },
};

export const RUNNING_PDF = 'https://irp.cdn-website.com/22d35c09/files/uploaded/Running_Your_Race_Ebook.pdf';

export interface Book {
  slug: string;
  title: string;
  subtitle: string;
  short: string;
  blurb: string[];
  list?: { intro: string; items: string[] };
  after?: string[];
  buy: { href: string; label: string };
  note?: string;
  categories: string[];
}

export const books: Book[] = [
  {
    slug: 'healing-our-broken-places',
    title: 'Healing Our Broken Places',
    subtitle: 'Helping One Another to Reach Our Full Potential in Christ as We Allow God to Heal Our Wounded Soul',
    short: 'Salvation and healing are not the same thing. This is the book about the second one.',
    blurb: [
      'Many believers love Jesus deeply, yet still carry wounds, patterns, and struggles that don’t seem to go away. Why is that? In Healing Our Broken Places, Roger Loomis addresses the often-overlooked reality that salvation and healing are not the same thing. While our spirit is made new in Christ, our soul (our mind, will, and emotions) may still carry pain from the past.',
    ],
    list: {
      intro: 'With biblical clarity, pastoral wisdom, and real-life insight, this book helps you:',
      items: [
        'Understand the difference between salvation and soul healing',
        'Identify hidden wounds that affect your thoughts, relationships, and behavior',
        'Break free from cycles of pain, fear, and emotional strongholds',
        'Walk in the fullness of life that Jesus promised',
      ],
    },
    after: [
      'This is not about condemnation. It’s about freedom. Whether you are struggling personally or helping others in ministry, Healing Our Broken Places offers a clear and compassionate path toward restoration. You’ll discover that healing is not only possible. It’s part of God’s plan for your life.',
    ],
    buy: { href: 'https://amazon.com/dp/B0GV1T7XSS', label: 'Buy on Amazon' },
    note: '#1 New Release in Religious Counseling on Amazon. 328 pages, published March 24, 2026.',
    categories: ['Healing', 'Christian Living', 'Weekly Encouragement'],
  },
  {
    slug: 'raising-parents-is-tough',
    title: 'Raising Parents Is Tough',
    subtitle: 'A Practical Guide to Biblical Parenting',
    short: 'Discipline, teenagers, blended families and the empty nest, from a father of four.',
    blurb: [
      'Parenting doesn’t come with a handbook, until now. Packed with wisdom, humor, and real-world advice, Raising Parents Is Tough offers practical tools for raising children with love, integrity, and Biblical principles.',
      'Written by Roger Loomis, a pastor, husband, father of four, and grandfather, this guide covers everything from disciplining toddlers to navigating teen challenges, managing blended families, and embracing the empty nest. With insights from Scripture and trusted experts, this is the ultimate survival manual for today’s parents.',
    ],
    buy: { href: 'https://amazon.com/Raising-Parents-Tough-Parenting-Survival/dp/1958304603', label: 'Buy on Amazon' },
    categories: ['Family'],
  },
  {
    slug: 'monday-morning-preacher',
    title: 'Monday Morning Preacher',
    subtitle: 'Lessons for Navigating Ministry Challenges',
    short: 'Forty real problems pastors face, and what 43 years of ministry taught him about each one.',
    blurb: [
      'Pastors face unique and often overlooked challenges in today’s church environment. Monday Morning Preacher explores 40 real-world issues, from declining attendance to internal conflicts, that pastors must identify and address to strengthen their churches.',
      'With practical insights, reflection questions, and wisdom from 43 years of ministry, Roger Loomis offers a guide for both new and seasoned pastors to navigate their calling with clarity and purpose. A must-read for anyone passionate about healthier churches and impactful ministry.',
    ],
    buy: { href: 'https://amazon.com/dp/1639034358', label: 'Buy on Amazon' },
    categories: ['Leadership', 'Church Life'],
  },
  {
    slug: 'running-your-race',
    title: 'Running Your Race',
    subtitle: 'A Foundation for Serious Christ Followers',
    short: 'A free guide for new believers, in eight sections made for walking through with a friend.',
    blurb: [
      'This guide for serious Christ followers lays a foundation for understanding the Bible and living out the Christian life as a race. Covering salvation, spiritual disciplines, and summaries of every book in the Bible, this manual helps believers stay the course and finish strong in their faith.',
    ],
    list: {
      intro: 'Topics covered:',
      items: [
        'Leaving the Starting Block: salvation',
        'Mile Markers: key spiritual disciplines',
        'Running Through the Gospels',
        'Rounding the Curve Toward Acts and the Epistles',
        'A Marathon Not a Sprint: New Testament highlights',
        'Pushing Through the Old Testament',
        'Staying on Course and Crossing the Finish Line',
      ],
    },
    buy: { href: RUNNING_PDF, label: 'Download it free' },
    categories: ['Faith & Salvation'],
  },
];

export const bookFor = (category: string) => books.find((b) => b.categories.includes(category)) ?? books[0];
