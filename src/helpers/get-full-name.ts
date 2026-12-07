export default function getFullName(err: Error): string {
  const names: string[] = [];
  let prototype = Object.getPrototypeOf(err);
  while (prototype.name) {
    names.unshift(prototype.name);
    prototype = Object.getPrototypeOf(prototype);
  }
  return names.join('.');
}
