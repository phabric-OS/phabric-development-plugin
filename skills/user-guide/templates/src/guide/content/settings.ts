import type { GuidePage } from '../types'

/* A page whose documentation is not written yet: `status: 'coming'` renders the
   "Documentation coming" placeholder above the outline. Every page in the app's
   navigation gets an entry — the User Guide button is on every page. */
export const settings: GuidePage = {
  id: 'settings',
  title: 'Settings',
  summary: 'How the app is configured.',
  topics: [
    {
      id: 'settings.overview',
      title: 'Settings at a glance',
      summary: 'What Settings is for.',
      status: 'coming',
      sections: [
        {
          id: 'set.overview',
          title: 'What Settings is for',
          blocks: [{ kind: 'p', text: 'Settings holds the options that change how the whole app behaves.' }],
        },
      ],
    },
  ],
}
