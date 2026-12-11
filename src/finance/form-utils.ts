export const options = (labels: readonly string[]) =>
  labels.map((label) => ({ id: label, name: label }));
export const get = (data: FormData, name: string) =>
  String(data.get(name) ?? "");
export function saveFile(name: string, contents: Blob) {
  const url = URL.createObjectURL(contents),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
