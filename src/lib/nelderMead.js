/**
 * Textbook Nelder-Mead simplex minimization (derivative-free).
 * Written from scratch for calibrating PFVI parameters in-browser.
 */
export function minimizeNelderMead(objective, initialPoint, options = {}) {
  const maxIterations = options.maxIterations ?? 500;
  const tol = options.tol ?? 1e-7;
  const alpha = 1.0; // reflection
  const gamma = 2.0; // expansion
  const rho = 0.5; // contraction
  const sigma = 0.5; // shrink

  const dim = initialPoint.length;
  const simplex = [initialPoint.slice()];

  for (let i = 0; i < dim; i += 1) {
    const vertex = initialPoint.slice();
    const step =
      options.steps?.[i] ??
      (Math.abs(vertex[i]) > 1e-4 ? 0.15 * Math.abs(vertex[i]) : 0.15);
    vertex[i] += step;
    simplex.push(vertex);
  }

  let values = simplex.map((pt) => objective(pt));
  let iterations = 0;

  while (iterations < maxIterations) {
    iterations += 1;

    // Sort simplex vertices by objective value ascending
    const order = simplex.map((_, idx) => idx).sort((a, b) => values[a] - values[b]);
    const sortedSimplex = order.map((idx) => simplex[idx]);
    const sortedValues = order.map((idx) => values[idx]);
    for (let i = 0; i <= dim; i += 1) {
      simplex[i] = sortedSimplex[i];
      values[i] = sortedValues[i];
    }

    // Check convergence via spread of function values and vertex distances
    const fRange = Math.abs(values[dim] - values[0]);
    if (fRange < tol) {
      let maxDist = 0;
      for (let i = 1; i <= dim; i += 1) {
        let d = 0;
        for (let j = 0; j < dim; j += 1) {
          d += Math.abs(simplex[i][j] - simplex[0][j]);
        }
        if (d > maxDist) maxDist = d;
      }
      if (maxDist < tol) break;
    }

    // Centroid of all vertices except the worst (index dim)
    const centroid = new Array(dim).fill(0);
    for (let i = 0; i < dim; i += 1) {
      for (let j = 0; j < dim; j += 1) {
        centroid[j] += simplex[i][j] / dim;
      }
    }

    const worst = simplex[dim];

    // Reflection
    const reflected = centroid.map((c, j) => c + alpha * (c - worst[j]));
    const fReflected = objective(reflected);

    if (fReflected >= values[0] && fReflected < values[dim - 1]) {
      simplex[dim] = reflected;
      values[dim] = fReflected;
      continue;
    }

    // Expansion
    if (fReflected < values[0]) {
      const expanded = centroid.map((c, j) => c + gamma * (reflected[j] - c));
      const fExpanded = objective(expanded);
      if (fExpanded < fReflected) {
        simplex[dim] = expanded;
        values[dim] = fExpanded;
      } else {
        simplex[dim] = reflected;
        values[dim] = fReflected;
      }
      continue;
    }

    // Contraction (outside or inside)
    if (fReflected < values[dim]) {
      const contracted = centroid.map((c, j) => c + rho * (reflected[j] - c));
      const fContracted = objective(contracted);
      if (fContracted <= fReflected) {
        simplex[dim] = contracted;
        values[dim] = fContracted;
        continue;
      }
    } else {
      const contracted = centroid.map((c, j) => c + rho * (worst[j] - c));
      const fContracted = objective(contracted);
      if (fContracted < values[dim]) {
        simplex[dim] = contracted;
        values[dim] = fContracted;
        continue;
      }
    }

    // Shrink toward best vertex
    const best = simplex[0];
    for (let i = 1; i <= dim; i += 1) {
      simplex[i] = simplex[i].map((v, j) => best[j] + sigma * (v - best[j]));
      values[i] = objective(simplex[i]);
    }
  }

  return {
    x: simplex[0],
    fx: values[0],
    iterations,
  };
}
