# Frontend Contexts

This file describes the global state used in the frontend.

- **CurrentPaper Context** → currently selected paper
- **Graph Context** → graph nodes and links

---

# CurrentPaper Context

Use this to read or update the currently selected paper.

## Usage

```tsx
import { useCurrentPaper } from "@/contexts/currentPaper";

const { currentPaper, setCurrentPaper, clearCurrentPaper } = useCurrentPaper();
```

## Values

| Name                     | Type                | Description        |
| ------------------------ | ------------------- | ------------------ |
| `currentPaper`           | `PaperType \| null` | Selected paper     |
| `setCurrentPaper(paper)` | function            | Set selected paper |
| `clearCurrentPaper()`    | function            | Clear selection    |

## Paper Type

```ts
type PaperType = {
  id: string;
  doi: string | null;
  title: string;
  authors: string[];
  abstract: string | null;
  published_year: number | null;
  use_as_citation: number;
  topics: string[];
};
```

## Examples

### Read current paper

```tsx
const { currentPaper } = useCurrentPaper();

console.log(currentPaper);
```

### Set current paper

```tsx
const { setCurrentPaper } = useCurrentPaper();

setCurrentPaper(paper);
```

### Clear current paper

```tsx
const { clearCurrentPaper } = useCurrentPaper();

clearCurrentPaper();
```

---

# Graph Context

Use this to read or update graph data for the visualization.

## Usage

```tsx
import { useGraph } from "@/contexts/currentGraph";

const { nodes, links, setNodes, setLinks } = useGraph();
```

## Values

| Name              | Type         | Description   |
| ----------------- | ------------ | ------------- |
| `nodes`           | `NodeData[]` | Graph nodes   |
| `links`           | `LinkData[]` | Graph links   |
| `setNodes(nodes)` | function     | Replace nodes |
| `setLinks(links)` | function     | Replace links |

## Types

```ts
type PaperDataNode = {
  title: string;
  author: string;
  year: number;
  citations: number;
  topics: string[];
};

type NodeData = {
  id: string;
  layer: 0 | 1 | 2;
  data: PaperDataNode;
};

type LinkData = {
  source: string | NodeData;
  target: string | NodeData;
};
```

## Examples

### Read graph data

```tsx
const { nodes, links } = useGraph();

console.log(nodes);
console.log(links);
```

### Write graph data

```tsx
const { setNodes, setLinks } = useGraph();

setNodes(data.nodes);
setLinks(data.links);
```

### Clear graph data

```tsx
const { setNodes, setLinks } = useGraph();

setNodes([]);
setLinks([]);
```
