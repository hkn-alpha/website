import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import type { Query } from "firebase/firestore";
import { readable } from "svelte/store";
import type { Readable } from "svelte/store";
import { db } from "../firebase";

export type WithId<T> = T & { id: string };

function watchQuery<T>(source: Query, name: string): Readable<WithId<T>[] | undefined> {
  return readable<WithId<T>[] | undefined>(undefined, (set) =>
    onSnapshot(
      source,
      (snapshot) => set(snapshot.docs.map((d) => ({ ...(d.data() as T), id: d.id }))),
      (e) => console.error(`Couldn't load ${name}:`, e)
    )
  );
}

/** A live copy of a collection; undefined while it loads */
export const watchCollection = <T>(name: string) => watchQuery<T>(collection(db, name), name);

/** Like watchCollection, but only the entries that belong to one initiate */
export const watchEntriesOf = <T>(name: string, initiateId: string) =>
  watchQuery<T>(query(collection(db, name), where("initiateId", "==", initiateId)), name);

/** A live copy of one document; undefined while it loads, null if it doesn't exist */
export function watchDocument<T>(path: string): Readable<T | null | undefined> {
  return readable<T | null | undefined>(undefined, (set) =>
    onSnapshot(
      doc(db, path),
      (snapshot) => set(snapshot.exists() ? (snapshot.data() as T) : null),
      (e) => console.error(`Couldn't load ${path}:`, e)
    )
  );
}
