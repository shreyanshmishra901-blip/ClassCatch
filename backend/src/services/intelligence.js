function tokenize(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function similarityScore(a, b) {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let overlap = 0;
  for (const token of setA) {
    if (setB.has(token)) overlap += 1;
  }
  return overlap / Math.min(setA.size, setB.size);
}

/**
 * Compares a newly extracted task against existing tasks to detect:
 * 1. Duplicate assignments
 * 2. Changed deadlines for the same assignment
 * 3. Deadline time collisions across different assignments
 */
export function analyzeClassroomConflicts(candidate, existingTasks = []) {
  const notes = [];
  const matchedTaskIds = [];

  for (const existing of existingTasks) {
    if (existing.status === "completed") continue;

    const titleSim = similarityScore(candidate.title, existing.title);
    const subjectMatch =
      candidate.subject &&
      existing.subject &&
      candidate.subject.toLowerCase() === existing.subject.toLowerCase();

    const isLikelySameTask = titleSim >= 0.6 || (subjectMatch && titleSim >= 0.4);

    if (isLikelySameTask) {
      matchedTaskIds.push(existing.id);

      if (
        candidate.deadline &&
        existing.deadline &&
        candidate.deadline !== existing.deadline
      ) {
        notes.push(
          `Deadline change detected vs existing "${existing.title}" (${existing.source}): existing deadline is ${existing.deadline}, new input says ${candidate.deadline}.`
        );
      } else {
        notes.push(
          `Possible duplicate of existing task "${existing.title}" (captured via ${existing.source}).`
        );
      }
      continue;
    }

    if (candidate.deadline && existing.deadline) {
      const d1 = new Date(candidate.deadline).getTime();
      const d2 = new Date(existing.deadline).getTime();
      if (!Number.isNaN(d1) && !Number.isNaN(d2)) {
        const diffHours = Math.abs(d1 - d2) / (1000 * 60 * 60);
        if (diffHours <= 3) {
          notes.push(
            `Deadline conflict: "${existing.title}" (${existing.subject}) is also due within ${Math.round(
              diffHours * 10
            ) / 10}h (${existing.deadline}).`
          );
        }
      }
    }
  }

  return {
    hasConflicts: notes.length > 0,
    conflictNote: notes.join(" "),
    matchedTaskIds,
  };
}

