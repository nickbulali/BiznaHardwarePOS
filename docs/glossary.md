# Glossary

| Term              | Meaning                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| Branch server     | Node service on a store's LAN running the PowerSync client; holds that branch's SQLite and serves the tills     |
| Device account    | Supabase Auth user that represents one branch server or device; its JWT authorises sync and Edge Function calls |
| PowerSync Service | Replicates Supabase Postgres to client SQLite databases according to Sync Streams                               |
| Sync Streams      | YAML-defined queries deciding which rows each client downloads                                                  |
| Upload queue      | PowerSync's local record of writes waiting to be sent to Supabase                                               |
| Upload connector  | Branch-server code that sends queued writes to the `powersync-upload` Edge Function                             |
| Sync rejection    | An uploaded write the backend refused permanently; stored for review                                            |
| Standalone mode   | A single-till shop running the branch server inside the Electron main process                                   |
| Tier              | Price list for a customer class: retail, wholesale, contractor                                                  |
| Base unit         | The unit a variant's stock is counted in                                                                        |
| Milli-unit        | 1/1000 of a unit; all quantities are stored as integer milli-units                                              |
| Order slip        | Unpaid order created by an attendant, paid at the cashier, released by the storekeeper                          |
| GRN               | Goods received note — records stock arriving from a supplier                                                    |
| Z-report          | End-of-shift till summary                                                                                       |
| STK push          | M-Pesa prompt sent to the customer's phone                                                                      |
| C2B               | Customer-initiated M-Pesa payment to the paybill/till                                                           |
| eTIMS             | KRA electronic tax invoice management system                                                                    |
