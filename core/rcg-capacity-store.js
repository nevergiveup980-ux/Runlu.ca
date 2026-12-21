// Inject a dedicated server-side rcg_pulse_reader connection, never a browser client.
export function createCapacityStore(db){
 if(typeof db?.query!=="function")throw Error("invalid_database");
 return Object.freeze({async history(days){
  if(![7,30,90].includes(days))throw Error("invalid_period");
  return db.query("select day::text, measured_at, database_bytes, garden_bytes, messages_total, messages_24h from rcg_private.read_capacity_history($1::integer)",[days]);
 }});
}
