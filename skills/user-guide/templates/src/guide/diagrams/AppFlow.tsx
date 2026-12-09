import { Arrow, Bar, Box, Text } from './shapes'

/* A CONCEPT diagram: where this page sits in the larger process. Three stages,
   left to right, coloured accent → surface → brand — the same as the reference
   app's "Workbench → Testbench → Tech-Ops". */
export function AppFlow() {
  return (
    <>
      <Box x={20} y={40} w={170} h={90} tone="accent" />
      <Text x={105} y={74} size={14} weight="bold" anchor="middle" tone="onAccent">
        Home
      </Text>
      <Text x={105} y={96} anchor="middle" tone="onAccent">
        Create the request
      </Text>

      <Box x={235} y={40} w={170} h={90} />
      <Text x={320} y={74} size={14} weight="bold" anchor="middle">
        Review
      </Text>
      <Text x={320} y={96} anchor="middle" tone="muted">
        Checked — drafts too
      </Text>
      <Bar x={280} y={112} w={80} />

      <Box x={450} y={40} w={170} h={90} tone="brand" />
      <Text x={535} y={74} size={14} weight="bold" anchor="middle" tone="onBrand">
        Published
      </Text>
      <Text x={535} y={96} anchor="middle" tone="onBrand">
        Live for everyone
      </Text>

      <Arrow d="M192 85 L231 85" />
      <Arrow d="M407 85 L446 85" />
    </>
  )
}
