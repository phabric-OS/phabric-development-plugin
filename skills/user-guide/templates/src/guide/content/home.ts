import type { GuideBlock, GuidePage, GuideSection } from '../types'

/* ============================================================================
   EXAMPLE CONTENT — the shape every page follows, zero → hero. Replace the words,
   keep the ladder:

     Page  "<Page> at a glance"   where it fits (flow diagram) · the views it holds
     Topic (one per view/feature) overview · key ideas · page tour (dissection) ·
                                  one section per component · field reference ·
                                  tasks · rules & troubleshooting

   Source of truth for every label, state and message: the feature's inventory
   (.claude/docs/user-guide/<feature>-inventory.md). Never write from memory.
   ============================================================================ */

/* Tasks are a bold lead-in and numbered steps; the ((n)) pins are the page tour's. */
const task = (title: string, steps: string[], note?: string): GuideBlock[] => [
  { kind: 'p', text: `**${title}**` },
  { kind: 'steps', items: steps },
  ...(note ? [{ kind: 'note', tone: 'info', text: note } as GuideBlock] : []),
]

const recordsOverview: GuideSection = {
  id: 'rec.overview',
  title: 'What this page is for',
  blocks: [
    {
      kind: 'p',
      text: 'Records holds **every request your team is working on**, from the moment it is created until it is published.',
    },
    {
      kind: 'terms',
      items: [
        { term: 'Record', text: 'One request: who asked, what for, and where it is in its life.' },
        { term: 'Owner', text: 'The person answerable for moving the record on.' },
      ],
    },
    {
      kind: 'note',
      tone: 'info',
      title: 'Drafts are safe',
      text: 'Nothing you change here is seen outside your team until you click [[Publish]].',
    },
  ],
}

const keyIdeas: GuideSection = {
  id: 'rec.key-ideas',
  title: 'Key ideas',
  blocks: [
    { kind: 'p', text: 'Words you will see across the page, and what each one means.' },
    {
      kind: 'terms',
      items: [
        { term: 'DRAFT', text: 'Not published. Change it as often as you like.' },
        { term: 'PUBLISHED', text: 'Live. Everyone with access can see it.' },
      ],
    },
  ],
}

const pageTour: GuideSection = {
  id: 'rec.page-tour',
  title: 'Page tour',
  pins: 'homePage',
  blocks: [
    {
      kind: 'p',
      text: 'The page reads top to bottom. Select a numbered item below the picture to jump to its section.',
    },
    { kind: 'diagram', diagram: 'homePage' },
    {
      kind: 'steps',
      items: [
        '((1)) **View tabs** switch between the views of this page.',
        '((2)) **Search** narrows the table to records that hold every word you type.',
        '((3)) [[New record]] starts a record from scratch.',
        '((4)) **Record rows** — click a row to open the record.',
      ],
    },
    { kind: 'p', text: 'What you may see instead of the page:' },
    {
      kind: 'table',
      head: ['What you see', 'What it means', 'What to do'],
      rows: [
        ['[[Loading records…]]', 'The page is reading its data.', 'Wait a moment.'],
        ['[[No records yet]]', 'There are no records at all.', 'Click [[New record]].'],
      ],
    },
  ],
  children: [
    {
      id: 'rec.toolbar',
      title: 'The toolbar',
      blocks: [
        {
          kind: 'p',
          text: 'Search ((2)) matches every word you type, in any order, and part-words too. [[New record]] ((3)) is always available.',
        },
      ],
    },
    {
      id: 'rec.field-name',
      title: 'Name',
      blocks: [
        { kind: 'p', text: 'Required. Up to 80 characters. Shown in the table and in search.' },
        { kind: 'note', tone: 'warning', text: 'Two records cannot share a name.' },
      ],
    },
  ],
}

const tasks: GuideSection = {
  id: 'rec.tasks',
  title: 'Tasks',
  pins: 'homePage',
  blocks: [
    ...task('Create a record', [
      'Click [[New record]] ((3)).',
      'Enter a [[Name]] and click [[Save]]. The record is saved as a DRAFT.',
    ]),
    ...task(
      'Publish a record',
      ['Open the record from its row ((4)).', 'Click [[Publish]].'],
      'Publishing cannot be undone from this page.',
    ),
  ],
}

const troubleshooting: GuideSection = {
  id: 'rec.troubleshooting',
  title: 'Rules and troubleshooting',
  blocks: [
    { kind: 'p', text: 'The rules most likely to stop you, and every error the page can show.' },
    {
      kind: 'table',
      head: ['If you see', 'It means', 'Do this'],
      rows: [['[[ERROR — this record cannot be saved yet]]', 'A required field is empty.', 'Fill the fields it lists, then [[Save]].']],
    },
  ],
}

export const home: GuidePage = {
  id: 'home',
  title: 'Home',
  summary: 'Where requests are created, reviewed and published.',
  topics: [
    {
      id: 'home.overview',
      title: 'Home at a glance',
      summary: 'What Home is for, and the views it holds.',
      status: 'ready',
      sections: [
        {
          id: 'home.where-it-fits',
          title: 'Where Home fits',
          pins: 'appFlow',
          blocks: [
            {
              kind: 'p',
              text: 'Home is where a request starts. Nothing you write here is seen outside your team until you publish it.',
            },
            { kind: 'diagram', diagram: 'appFlow' },
            {
              kind: 'steps',
              items: [
                '((1)) Create a record here. It starts as a **draft**.',
                '((2)) A reviewer checks it and changes nothing.',
                '((3)) Make it live with [[Publish]].',
              ],
            },
            {
              kind: 'note',
              tone: 'tip',
              text: 'On every Home view, a (?) beside a heading opens this guide at the part that explains it — in the page itself and in the panels that slide out from it.',
            },
          ],
        },
        {
          id: 'home.views',
          title: 'The views',
          blocks: [
            {
              kind: 'table',
              head: ['View', 'What it holds'],
              rows: [['[[Records]]', 'Every request your team is working on.']],
            },
          ],
        },
      ],
    },
    {
      id: 'home.records',
      title: 'Records',
      summary: 'Create, find and publish requests.',
      status: 'ready',
      sections: [recordsOverview, keyIdeas, pageTour, tasks, troubleshooting],
    },
  ],
}
