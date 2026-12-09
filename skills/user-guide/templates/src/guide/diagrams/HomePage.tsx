import { Bar, Box, Btn, Chip, Input, Line, Text } from './shapes'

/* A PAGE DISSECTION: a schematic replica of the real page, drawn top to bottom in
   the page's own order, using its real labels. Not a screenshot — an outline of
   what the reader needs to find, with numbered pins (see homePage.pins.ts). */
const ROWS: [string, string, boolean][] = [
  ['Office move', 'J. Rivera', false],
  ['Laptop refresh', 'A. Chen', true],
  ['Badge access', 'M. Okafor', false],
]

export function HomePage() {
  return (
    <>
      {/* View tabs */}
      <Text x={40} y={32} size={10} weight="bold">
        Records
      </Text>
      <rect x={40} y={38} width={50} height={2} className="ug-d-current" />
      <Text x={110} y={32} size={10} weight="bold" tone="muted">
        Archive
      </Text>
      <Line x1={40} y1={40} x2={600} y2={40} />

      {/* Toolbar */}
      <Box x={40} y={52} w={560} h={50} />
      <Input x={56} y={64} w={260} text="Search…" />
      <Btn x={488} y={64} w={100} label="New record" primary />

      {/* Table */}
      <Box x={40} y={114} w={560} h={130} />
      <Text x={56} y={136} size={9} weight="bold" caps tone="muted">
        Name
      </Text>
      <Text x={260} y={136} size={9} weight="bold" caps tone="muted">
        Owner
      </Text>
      <Text x={440} y={136} size={9} weight="bold" caps tone="muted">
        Status
      </Text>
      <Line x1={56} y1={144} x2={584} y2={144} />
      {ROWS.map(([name, owner, published], i) => (
        <g key={name}>
          <Text x={56} y={166 + i * 26}>
            {name}
          </Text>
          <Text x={260} y={166 + i * 26} tone="muted">
            {owner}
          </Text>
          <Chip x={440} y={155 + i * 26} w={76} label={published ? 'PUBLISHED' : 'DRAFT'} />
          <Bar x={540} y={163 + i * 26} w={40} />
        </g>
      ))}
    </>
  )
}
