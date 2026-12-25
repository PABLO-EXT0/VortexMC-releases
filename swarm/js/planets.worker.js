// Works out where every piece of a planet goes, away from the page so that scrolling stays smooth.
import { gen, genAll } from './planets.js?v=86ddc807ba';

onmessage = ({ data: { id, kinds, counts, cols, rows, slot } }) => {
  const g = counts ? genAll(kinds, counts, cols, rows) : gen(kinds[0], cols, rows, slot);
  postMessage({ id, ...g }, [g.P.buffer, g.M.buffer, g.K.buffer]);
};
