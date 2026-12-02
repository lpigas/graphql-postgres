export function mountPoint() {
  const root = document.getElementById("root");
  if (!root) throw new Error("Missing React root");
  return root;
}
