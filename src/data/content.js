// All site copy lives here so it can be edited without touching components.
// A future blog can add its own data file next to this one.

export const links = {
  linkedin: 'https://www.linkedin.com/in/aidan-day-991901198/',
  github: 'https://github.com/day22',
  soundcloud: 'https://soundcloud.com/aidan-day-2',
  // Track embedded in the About section's music player.
  featuredTrack: 'https://soundcloud.com/aidan-day-2/123a1',
};

export const hero = {
  eyebrow: 'aidanday.com / spec',
  headline: "Hi, I'm Aidan. I break software on purpose so it doesn't break by accident.",
  intro:
    "I'm a software development engineer in test in Portland, OR. So naturally, this site comes with its own test suite. Every claim about me is a passing test.",
};

// Lines shown in the hero's test runner.
export const testRun = [
  {
    file: 'about.spec.js',
    tests: [
      'grew up in Seattle, WA',
      'has lived in Portland, OR for 8 years',
      'skis, climbs, and mountain bikes',
      'keeps time on drums, piano, and guitar',
      'plays pickup soccer and on several teams',
      'supports the Seattle Sounders',
    ],
  },
  {
    file: 'experience.spec.js',
    tests: [
      'SAIF: leads company-wide quality standards',
      'SAIF: extends testing into production monitoring',
      'SAIF: mentors engineers in automation and AI',
      'Viewpoint: automated Azure workflows in C#',
    ],
  },
  {
    file: 'projects.spec.js',
    tests: ['The Yodeling Goat site has heart', 'Cranked maps are rideable'],
  },
];

export const about = {
  // One test-style tag per illustrated card, in paragraph order.
  cardTags: [
    'grew up in Seattle, WA',
    'tested end-to-end, box to box',
    'keeps time on drums, piano, and guitar',
  ],
  paragraphs: [
    "I grew up in Seattle and have called Portland home for the last eight years, so the Pacific Northwest is basically part of my personality. I grew up skiing, rock climbing, and mountain biking, and I'm happiest somewhere with a mountain in view.",
    "These days, a big part of my life is soccer. I play a lot of pickup and on several teams. I love it because it's a beautiful way to connect with people I'd never have met otherwise and might have nothing else in common with. And as a Seattle kid, I'm a big Seattle Sounders supporter.",
    'Music is the other half of me. I played drum set in jazz band and snare in marching band, and these days I produce my own music and play piano and guitar. Drumming taught me a lot about engineering: keep good time, listen to the people around you, and make everyone else sound better.',
    'At work, I\'m the person who asks "how do we know this works?" I love building the tests, standards, and dashboards that give teams the confidence to ship.',
  ],
};

export const experience = [
  {
    id: 'saif',
    role: 'Software Development Engineer in Test II',
    company: 'SAIF Corporation',
    type: 'Full-time',
    dates: 'Jul 2022 – Present',
    location: 'Portland, Oregon',
    points: [
      "Lead SAIF's company-wide software quality group. Ran an organization-wide evaluation of testing practices and turned the results into shared testing standards that every team approved and engineering leadership adopted as an official standard.",
      'Wrote Agile quality guidelines for Definition of Done and Definition of Ready, bringing 15+ people from four teams to agreement on shared practices.',
      'Extended quality into production through a job-share with the Site Reliability Engineering team: built production monitoring and alerting for vendor services and on-premises applications, and observability dashboards for our cloud applications.',
      "Supported 5+ production incidents as my team's representative, working with SRE on root cause analysis and validating fixes.",
      'Test across the full stack, from unit and component tests to integration, end-to-end, and manual validation, and led my team\'s adoption of new platform tooling.',
      'Built Python test frameworks with unittest and Selenium, and AWS immutable infrastructure with Terraform to run tests faster and more reliably.',
      'Mentor developers on test coverage and strategy, and help quality engineers build skills in automation and AI-assisted testing.',
    ],
  },
  {
    id: 'viewpoint',
    role: 'Software Development Engineer in Test Intern',
    company: 'Viewpoint, Trimble',
    type: 'Internship',
    dates: 'May 2021 – Aug 2021',
    location: 'Portland, Oregon, United States',
    points: [
      'Automated managerial and developer processes utilizing Azure API within C# console applications.',
      'Caught human errors and increased efficiency by saving one hour before each RTM.',
      'Operated within an Agile scrum team using Git to integrate code into the complex code base.',
      'Overhauled project documentation with wikis and comments to ensure the project was reproducible and reusable.',
    ],
  },
];

export const projects = [
  {
    id: 'yodeling-goat',
    title: 'The Yodeling Goat',
    url: 'https://theyodelinggoat.com',
    linkLabel: 'Visit theyodelinggoat.com',
    description:
      'I designed and built the website for The Yodeling Goat, a local folk music venue. My goal was to capture the personality and heart of the venue, so the site feels like walking through its door on a show night.',
  },
  {
    id: 'cranked',
    title: 'Maps for Cranked',
    url: 'https://store.steampowered.com/app/3989790',
    linkLabel: 'See Cranked on Steam',
    description:
      'I build community maps for Cranked, an indie downhill mountain biking game, turning real riding into terrain other players can shred. It combines two things I love: mountain biking and building things people play with.',
  },
];
