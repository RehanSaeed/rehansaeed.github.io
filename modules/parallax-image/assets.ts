import type { NuxtManifest } from "@nuxt/schema";

export const isMcpServerModule = (id: string): boolean =>
  /(?:^|\/)node_modules\/(?:.*\/)?@modelcontextprotocol\/server\//.test(
    id.replaceAll("\\", "/"),
  );

export const deferParallaxAssets = (manifest: NuxtManifest): Set<string> => {
  const roots = new Set(
    Object.entries(manifest)
      .filter(([id, resource]) =>
        [id, resource.src ?? ""].some((source) =>
          /(?:^|\/)img-auto-parallax\//.test(source.replaceAll("\\", "/")),
        ),
      )
      .map(([id]) => id),
  );
  const walk = (seeds: Iterable<string>, result: Set<string>) => {
    const pending = [...seeds];
    while (pending.length) {
      const id = pending.pop()!;
      const resource = manifest[id];
      if (!resource || result.has(id)) {
        continue;
      }
      result.add(id);
      pending.push(
        ...(resource.imports ?? []),
        ...(resource.dynamicImports ?? []),
      );
    }
  };

  const dependencies = new Set<string>();
  walk(roots, dependencies);
  const shared = new Set<string>();
  for (const [id, resource] of Object.entries(manifest)) {
    if (dependencies.has(id)) {
      continue;
    }
    walk(
      [...(resource.imports ?? []), ...(resource.dynamicImports ?? [])].filter(
        (dependency) => dependencies.has(dependency) && !roots.has(dependency),
      ),
      shared,
    );
  }

  const files = new Set<string>();
  for (const id of dependencies) {
    if (shared.has(id)) {
      continue;
    }
    const resource = manifest[id]!;
    files.add(resource.file);
    for (const file of [...(resource.css ?? []), ...(resource.assets ?? [])]) {
      files.add(file);
    }
  }
  for (const resource of Object.values(manifest)) {
    if (files.has(resource.file)) {
      resource.prefetch = false;
      resource.preload = false;
    } else {
      for (const file of [
        ...(resource.css ?? []),
        ...(resource.assets ?? []),
      ]) {
        files.delete(file);
      }
    }
  }
  return files;
};
