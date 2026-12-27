import type { Profile } from "./rules";
export async function api<T = Profile>(
  path: string,
  body?: object,
): Promise<T> {
  const response = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await response.json();
  if (!response.ok)
    throw Object.assign(
      Error(result.message || "Не удалось выполнить команду"),
      { status: response.status },
    );
  return result;
}
