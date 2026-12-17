// The pages, in nav order. Each one has its own #hash, so links can be shared and the browser's back
// button moves between pages.
export const PAGES = [
  {
    id: 'explore',
    label: 'Explore',
    icon: 'compass',
    lead: "Tables, results and squads from Europe's top five leagues and the Champions League.",
  },
  {
    id: 'schedule',
    label: 'Schedule',
    icon: 'calendar',
    lead: 'Every game by day, with live scores and kick-off times in your time zone.',
  },
  {
    id: 'news',
    label: 'News',
    icon: 'newspaper',
    lead: 'The latest stories from ESPN for each league and the Champions League.',
  },
  {
    id: 'builder',
    label: 'Team Builder',
    icon: 'shirt',
    lead: 'Save your own teams of the players you like, then send one into Team Battle.',
  },
  {
    id: 'battle',
    label: 'Team Battle',
    icon: 'swords',
    lead: 'Set two lineups from your squad and kick off a simulated match.',
  },
  // Reached from the account button in the header rather than the nav.
  {
    id: 'account',
    label: 'My KickoffFC',
    icon: 'user',
    lead: 'Your clubs, your saved teams and your account, after signing in with a username and password.',
    inNav: false,
  },
]

export const NAV_PAGES = PAGES.filter((page) => page.inNav !== false)

export function pageFromHash() {
  const id = window.location.hash.slice(1)
  return PAGES.some((page) => page.id === id) ? id : PAGES[0].id
}
