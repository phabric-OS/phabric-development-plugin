import { createContext } from 'react'

/* The arrowhead marker's id, unique per diagram: several diagrams share one guide
   page, and duplicate ids are invalid even where they happen to draw the same. */
export const MarkerContext = createContext('ug-arrowhead')
