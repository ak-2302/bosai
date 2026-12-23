export function groupSheltersByPosition(shelters) {
  const groups = new Map();
  for (const shelter of shelters) {
    const key = shelter.position.join(",");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(shelter);
  }
  return [...groups.values()];
}
