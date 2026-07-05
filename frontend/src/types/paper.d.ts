export type PaperBaseType = {
  doi: string | null;
  title: string;
  authors: string[];
  abstract: string | null;
  published_year: number | null;
  use_as_citation: number;
  topics: string[];
};

export type PaperType = PaperBaseType & {
  id: string;
};
