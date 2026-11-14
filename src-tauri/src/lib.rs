use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::{path::PathBuf, sync::Mutex};
use tauri::Manager;
use uuid::Uuid;

struct Store(Mutex<Connection>);

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct Caisse {
    id: Option<String>,
    numero: Option<i64>,
    date: String,
    noms: String,
    localites: String,
    sim: String,
    numero_agent: String,
    cash: i64,
    momo: i64,
    #[serde(default)]
    decaissement_cash: i64,
    #[serde(default)]
    decaissement_momo: i64,
    decaissements: i64,
    observations: String,
    #[serde(default)]
    total: i64,
    #[serde(default)]
    solde_cash: i64,
    #[serde(default)]
    solde_momo: i64,
    #[serde(default)]
    solde: i64,
    #[serde(default)]
    sync_status: String,
    #[serde(default)]
    updated_at: String,
}
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct FloatRow {
    id: Option<String>,
    numero: Option<i64>,
    date: String,
    noms: String,
    numeros: String,
    appro: i64,
    versements: i64,
    #[serde(default)]
    soldes: i64,
    #[serde(default)]
    sync_status: String,
    #[serde(default)]
    updated_at: String,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct DeletedCaisse {
    id: String,
    numero: i64,
    date: String,
    noms: String,
    localites: String,
    sim: String,
    numero_agent: String,
    cash: i64,
    momo: i64,
    decaissement_cash: i64,
    decaissement_momo: i64,
    decaissements: i64,
    observations: String,
    updated_at: String,
    device_id: String,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct DeletedFloat {
    id: String,
    numero: i64,
    date: String,
    noms: String,
    numeros: String,
    appro: i64,
    versements: i64,
    updated_at: String,
    device_id: String,
}
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SubscriptionCache {
    status: String,
    starts_at: Option<String>,
    expires_at: Option<String>,
    payment_reference: Option<String>,
    last_verified_at: Option<String>,
    #[serde(default)]
    entitlement_source: String,
}

fn db(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("digicaisse.sqlite3"))
}
fn init(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS caisse (id TEXT PRIMARY KEY, numero INTEGER NOT NULL UNIQUE, date TEXT NOT NULL, noms TEXT NOT NULL, localites TEXT NOT NULL DEFAULT '', sim TEXT NOT NULL DEFAULT '', numero_agent TEXT NOT NULL DEFAULT '', cash INTEGER NOT NULL DEFAULT 0, momo INTEGER NOT NULL DEFAULT 0, decaissement_cash INTEGER NOT NULL DEFAULT 0, decaissement_momo INTEGER NOT NULL DEFAULT 0, decaissements INTEGER NOT NULL DEFAULT 0, observations TEXT NOT NULL DEFAULT '', deleted INTEGER NOT NULL DEFAULT 0, sync_status TEXT NOT NULL DEFAULT 'PENDING_SYNC', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_synced_at TEXT, device_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS float_records (id TEXT PRIMARY KEY, numero INTEGER NOT NULL UNIQUE, date TEXT NOT NULL, noms TEXT NOT NULL, numeros TEXT NOT NULL DEFAULT '', appro INTEGER NOT NULL DEFAULT 0, versements INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, sync_status TEXT NOT NULL DEFAULT 'PENDING_SYNC', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_synced_at TEXT, device_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS financial_conflicts (id INTEGER PRIMARY KEY AUTOINCREMENT, table_name TEXT NOT NULL, record_id TEXT NOT NULL, local_snapshot TEXT NOT NULL, remote_snapshot TEXT NOT NULL, detected_at TEXT NOT NULL, resolved_at TEXT);
      CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY, status TEXT NOT NULL, starts_at TEXT, expires_at TEXT, payment_reference TEXT, last_verified_at TEXT, entitlement_source TEXT NOT NULL DEFAULT 'production');
      INSERT OR IGNORE INTO app_meta(key,value) VALUES ('caisse_sequence','0'),('float_sequence','0'),('device_id',''),('sync_owner','');")?;
    let columns = ["decaissement_cash", "decaissement_momo"];
    for column in columns {
        let exists: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM pragma_table_info('caisse') WHERE name=?1)",
            [column],
            |row| row.get(0),
        )?;
        if !exists {
            conn.execute_batch(&format!("ALTER TABLE caisse ADD COLUMN {column} INTEGER NOT NULL DEFAULT 0;"))?;
        }
    }
    conn.execute(
        "INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(1,?1)",
        [stamp()],
    )?;
    let d = Uuid::new_v4().to_string();
    conn.execute(
        "UPDATE app_meta SET value=?1 WHERE key='device_id' AND value=''",
        [d],
    )?;
    Ok(())
}
fn stamp() -> String {
    Utc::now().to_rfc3339()
}
fn recalc_caisse(c: &Connection) -> rusqlite::Result<Vec<Caisse>> {
    let mut stmt=c.prepare("SELECT id,numero,date,noms,localites,sim,numero_agent,cash,momo,decaissement_cash,decaissement_momo,decaissements,observations,sync_status,updated_at FROM caisse WHERE deleted=0 ORDER BY date,numero")?;
    let records = stmt
        .query_map([], |r| {
            Ok(Caisse {
                id: Some(r.get(0)?),
                numero: Some(r.get(1)?),
                date: r.get(2)?,
                noms: r.get(3)?,
                localites: r.get(4)?,
                sim: r.get(5)?,
                numero_agent: r.get(6)?,
                cash: r.get(7)?,
                momo: r.get(8)?,
                decaissement_cash: r.get(9)?,
                decaissement_momo: r.get(10)?,
                decaissements: r.get(11)?,
                observations: r.get(12)?,
                total: 0,
                solde_cash: 0,
                solde_momo: 0,
                solde: 0,
                sync_status: r.get(13)?,
                updated_at: r.get(14)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut balance = 0_i64;
    let mut out = Vec::new();
    for mut row in records {
        row.total = row.cash.saturating_add(row.momo);
        row.solde_cash = row.cash.saturating_sub(row.decaissement_cash);
        row.solde_momo = row.momo.saturating_sub(row.decaissement_momo);
        balance = balance
            .saturating_add(row.total)
            .saturating_sub(row.decaissement_cash)
            .saturating_sub(row.decaissement_momo)
            .saturating_sub(row.decaissements);
        row.solde = balance;
        out.push(row);
    }
    Ok(out)
}
fn recalc_float(c: &Connection) -> rusqlite::Result<Vec<FloatRow>> {
    let mut stmt=c.prepare("SELECT id,numero,date,noms,numeros,appro,versements,sync_status,updated_at FROM float_records WHERE deleted=0 ORDER BY date,numero")?;
    let records = stmt
        .query_map([], |r| {
            Ok(FloatRow {
                id: Some(r.get(0)?),
                numero: Some(r.get(1)?),
                date: r.get(2)?,
                noms: r.get(3)?,
                numeros: r.get(4)?,
                appro: r.get(5)?,
                versements: r.get(6)?,
                soldes: 0,
                sync_status: r.get(7)?,
                updated_at: r.get(8)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut balances = std::collections::HashMap::<String, i64>::new();
    let mut out = Vec::new();
    for mut row in records {
        let key = row.noms.to_lowercase();
        let prior = *balances.get(&key).unwrap_or(&0);
        row.soldes = prior
            .saturating_add(row.appro)
            .saturating_sub(row.versements);
        balances.insert(key, row.soldes);
        out.push(row);
    }
    Ok(out)
}
#[tauri::command]
fn list_caisse(store: tauri::State<Store>) -> Result<Vec<Caisse>, String> {
    let connection = store.0.lock().map_err(|e| e.to_string())?;
    recalc_caisse(&connection).map_err(|e| e.to_string())
}
#[tauri::command]
fn list_float(store: tauri::State<Store>) -> Result<Vec<FloatRow>, String> {
    let connection = store.0.lock().map_err(|e| e.to_string())?;
    recalc_float(&connection).map_err(|e| e.to_string())
}
#[tauri::command]
fn list_deleted(
    store: tauri::State<Store>,
) -> Result<(Vec<DeletedCaisse>, Vec<DeletedFloat>), String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let mut sc=c.prepare("SELECT id,numero,date,noms,localites,sim,numero_agent,cash,momo,decaissement_cash,decaissement_momo,decaissements,observations,updated_at,device_id FROM caisse WHERE deleted=1 AND sync_status='PENDING_SYNC' AND id NOT LIKE 'demo-%'").map_err(|e|e.to_string())?;
    let caisse = sc
        .query_map([], |r| {
            Ok(DeletedCaisse {
                id: r.get(0)?,
                numero: r.get(1)?,
                date: r.get(2)?,
                noms: r.get(3)?,
                localites: r.get(4)?,
                sim: r.get(5)?,
                numero_agent: r.get(6)?,
                cash: r.get(7)?,
                momo: r.get(8)?,
                decaissement_cash: r.get(9)?,
                decaissement_momo: r.get(10)?,
                decaissements: r.get(11)?,
                observations: r.get(12)?,
                updated_at: r.get(13)?,
                device_id: r.get(14)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;
    let mut sf=c.prepare("SELECT id,numero,date,noms,numeros,appro,versements,updated_at,device_id FROM float_records WHERE deleted=1 AND sync_status='PENDING_SYNC' AND id NOT LIKE 'demo-%'").map_err(|e|e.to_string())?;
    let floats = sf
        .query_map([], |r| {
            Ok(DeletedFloat {
                id: r.get(0)?,
                numero: r.get(1)?,
                date: r.get(2)?,
                noms: r.get(3)?,
                numeros: r.get(4)?,
                appro: r.get(5)?,
                versements: r.get(6)?,
                updated_at: r.get(7)?,
                device_id: r.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;
    Ok((caisse, floats))
}
#[tauri::command]
fn get_subscription(store: tauri::State<Store>) -> Result<Option<SubscriptionCache>, String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    c.query_row("SELECT status,starts_at,expires_at,payment_reference,last_verified_at,entitlement_source FROM subscriptions WHERE id IN ('account-cache','local-demo') ORDER BY CASE id WHEN 'local-demo' THEN 0 ELSE 1 END LIMIT 1",[],|r|Ok(SubscriptionCache{status:r.get(0)?,starts_at:r.get(1)?,expires_at:r.get(2)?,payment_reference:r.get(3)?,last_verified_at:r.get(4)?,entitlement_source:r.get(5)?})).optional().map_err(|e|e.to_string())
}
#[tauri::command]
fn bind_sync_owner(user_id: String, store: tauri::State<Store>) -> Result<(), String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let owner: String = c
        .query_row(
            "SELECT value FROM app_meta WHERE key='sync_owner'",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    if owner.is_empty() {
        c.execute(
            "UPDATE app_meta SET value=?1 WHERE key='sync_owner'",
            [user_id],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    } else if owner == user_id {
        Ok(())
    } else {
        Err("This local database is linked to a different cloud account.".into())
    }
}
#[tauri::command]
fn cache_subscription(info: SubscriptionCache, store: tauri::State<Store>) -> Result<(), String> {
    if !["ACTIVE", "EXPIRED", "PENDING", "CANCELLED"].contains(&info.status.as_str()) {
        return Err("Invalid subscription status".into());
    }
    let c = store.0.lock().map_err(|e| e.to_string())?;
    c.execute("INSERT OR REPLACE INTO subscriptions(id,status,starts_at,expires_at,payment_reference,last_verified_at,entitlement_source) VALUES('account-cache',?1,?2,?3,?4,?5,'production')",params![info.status,info.starts_at,info.expires_at,info.payment_reference,info.last_verified_at]).map_err(|e|e.to_string())?;
    Ok(())
}
#[tauri::command]
fn save_caisse(record: Caisse, store: tauri::State<Store>) -> Result<Vec<Caisse>, String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let tx = c.unchecked_transaction().map_err(|e| e.to_string())?;
    let id = record.id.unwrap_or_else(|| Uuid::new_v4().to_string());
    let now = stamp();
    let device: String = tx
        .query_row(
            "SELECT value FROM app_meta WHERE key='device_id'",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    let current: Option<i64> = tx
        .query_row("SELECT numero FROM caisse WHERE id=?1", [&id], |r| r.get(0))
        .optional()
        .map_err(|e| e.to_string())?;
    let number = if let Some(n) = current {
        n
    } else if let Some(n) = record.numero {
        tx.execute(
            "UPDATE app_meta SET value=MAX(CAST(value AS INTEGER),?1) WHERE key='caisse_sequence'",
            [n],
        )
        .map_err(|e| e.to_string())?;
        n
    } else {
        tx.query_row("UPDATE app_meta SET value=CAST(value AS INTEGER)+1 WHERE key='caisse_sequence' RETURNING CAST(value AS INTEGER)",[],|r|r.get(0)).map_err(|e|e.to_string())?
    };
    tx.execute("INSERT INTO caisse(id,numero,date,noms,localites,sim,numero_agent,cash,momo,decaissement_cash,decaissement_momo,decaissements,observations,deleted,sync_status,created_at,updated_at,device_id) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,0,'PENDING_SYNC',?14,?14,?15) ON CONFLICT(id) DO UPDATE SET date=excluded.date,noms=excluded.noms,localites=excluded.localites,sim=excluded.sim,numero_agent=excluded.numero_agent,cash=excluded.cash,momo=excluded.momo,decaissement_cash=excluded.decaissement_cash,decaissement_momo=excluded.decaissement_momo,decaissements=excluded.decaissements,observations=excluded.observations,updated_at=excluded.updated_at,sync_status='PENDING_SYNC',deleted=0",params![id,number,record.date,record.noms,record.localites,record.sim,record.numero_agent,record.cash,record.momo,record.decaissement_cash,record.decaissement_momo,record.decaissements,record.observations,now,device]).map_err(|e|e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    recalc_caisse(&c).map_err(|e| e.to_string())
}
#[tauri::command]
fn delete_caisse(id: String, store: tauri::State<Store>) -> Result<Vec<Caisse>, String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    c.execute(
        "UPDATE caisse SET deleted=1,sync_status='PENDING_SYNC',updated_at=?2 WHERE id=?1",
        params![id, stamp()],
    )
    .map_err(|e| e.to_string())?;
    recalc_caisse(&c).map_err(|e| e.to_string())
}
#[tauri::command]
fn save_float(record: FloatRow, store: tauri::State<Store>) -> Result<Vec<FloatRow>, String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let tx = c.unchecked_transaction().map_err(|e| e.to_string())?;
    let id = record.id.unwrap_or_else(|| Uuid::new_v4().to_string());
    let now = stamp();
    let device: String = tx
        .query_row(
            "SELECT value FROM app_meta WHERE key='device_id'",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    let current: Option<i64> = tx
        .query_row("SELECT numero FROM float_records WHERE id=?1", [&id], |r| {
            r.get(0)
        })
        .optional()
        .map_err(|e| e.to_string())?;
    let number = if let Some(n) = current {
        n
    } else if let Some(n) = record.numero {
        tx.execute(
            "UPDATE app_meta SET value=MAX(CAST(value AS INTEGER),?1) WHERE key='float_sequence'",
            [n],
        )
        .map_err(|e| e.to_string())?;
        n
    } else {
        tx.query_row("UPDATE app_meta SET value=CAST(value AS INTEGER)+1 WHERE key='float_sequence' RETURNING CAST(value AS INTEGER)",[],|r|r.get(0)).map_err(|e|e.to_string())?
    };
    tx.execute("INSERT INTO float_records(id,numero,date,noms,numeros,appro,versements,deleted,sync_status,created_at,updated_at,device_id) VALUES(?1,?2,?3,?4,?5,?6,?7,0,'PENDING_SYNC',?8,?8,?9) ON CONFLICT(id) DO UPDATE SET date=excluded.date,noms=excluded.noms,numeros=excluded.numeros,appro=excluded.appro,versements=excluded.versements,deleted=0,updated_at=excluded.updated_at,sync_status='PENDING_SYNC'",params![id,number,record.date,record.noms,record.numeros,record.appro,record.versements,now,device]).map_err(|e|e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    recalc_float(&c).map_err(|e| e.to_string())
}
#[tauri::command]
fn delete_float(id: String, store: tauri::State<Store>) -> Result<Vec<FloatRow>, String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    c.execute(
        "UPDATE float_records SET deleted=1,sync_status='PENDING_SYNC',updated_at=?2 WHERE id=?1",
        params![id, stamp()],
    )
    .map_err(|e| e.to_string())?;
    recalc_float(&c).map_err(|e| e.to_string())
}
#[cfg(debug_assertions)]
#[tauri::command]
fn seed_demo(store: tauri::State<Store>) -> Result<(), String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let tx = c.unchecked_transaction().map_err(|e| e.to_string())?;
    tx.execute("DELETE FROM caisse", [])
        .map_err(|e| e.to_string())?;
    tx.execute("DELETE FROM float_records", [])
        .map_err(|e| e.to_string())?;
    let device: String = tx
        .query_row(
            "SELECT value FROM app_meta WHERE key='device_id'",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    let now = stamp();
    let demo = [
        (
            "demo-c1",
            1,
            "2026-09-28",
            "REPORT",
            "Agence centrale",
            "COFFRE_PRINCIPAL",
            "—",
            4000000_i64,
            5000000_i64,
            0_i64,
            "Exemple de démonstration",
        ),
        (
            "demo-c2",
            2,
            "2026-09-29",
            "BABA",
            "Maroua",
            "MTN_PRO_01",
            "699123456",
            500000,
            300000,
            0,
            "Exemple de démonstration",
        ),
        (
            "demo-c3",
            3,
            "2026-09-30",
            "ACHAT EVD",
            "Douala",
            "MTN_SERV_03",
            "655001122",
            0,
            0,
            200000,
            "Exemple de démonstration",
        ),
    ];
    for (id, n, d, name, loc, sim, phone, cash, momo, out, note) in demo {
        tx.execute("INSERT INTO caisse(id,numero,date,noms,localites,sim,numero_agent,cash,momo,decaissements,observations,sync_status,created_at,updated_at,device_id) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,'PENDING_SYNC',?12,?12,?13)",params![id,n,d,name,loc,sim,phone,cash,momo,out,note,now,device]).map_err(|e|e.to_string())?;
    }
    tx.execute("INSERT INTO float_records(id,numero,date,noms,numeros,appro,versements,sync_status,created_at,updated_at,device_id) VALUES('demo-f1',1,'2026-09-30','BABA','699123456',500000,200000,'PENDING_SYNC',?1,?1,?2)",params![now,device]).map_err(|e|e.to_string())?;
    tx.execute(
        "UPDATE app_meta SET value='3' WHERE key='caisse_sequence'",
        [],
    )
    .map_err(|e| e.to_string())?;
    tx.execute(
        "UPDATE app_meta SET value='1' WHERE key='float_sequence'",
        [],
    )
    .map_err(|e| e.to_string())?;
    tx.execute("INSERT OR REPLACE INTO subscriptions(id,status,entitlement_source) VALUES('local-demo','ACTIVE','demo')",[]).map_err(|e|e.to_string())?;
    tx.commit().map_err(|e| e.to_string())
}

#[tauri::command]
fn clear_local(store: tauri::State<Store>) -> Result<(), String> {
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let tx = c.unchecked_transaction().map_err(|e| e.to_string())?;
    tx.execute("DELETE FROM caisse", [])
        .map_err(|e| e.to_string())?;
    tx.execute("DELETE FROM float_records", [])
        .map_err(|e| e.to_string())?;
    tx.execute(
        "DELETE FROM subscriptions WHERE entitlement_source='demo'",
        [],
    )
    .map_err(|e| e.to_string())?;
    tx.execute(
        "UPDATE app_meta SET value='0' WHERE key IN ('caisse_sequence','float_sequence')",
        [],
    )
    .map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())
}

#[tauri::command]
fn mark_synced(
    table: String,
    ids: Vec<String>,
    versions: Option<std::collections::HashMap<String, String>>,
    store: tauri::State<Store>,
) -> Result<(), String> {
    let sql=match table.as_str(){"caisse"=>("UPDATE caisse SET sync_status='SYNCED',last_synced_at=?2 WHERE id=?1 AND id NOT LIKE 'demo-%'","UPDATE caisse SET sync_status='SYNCED',last_synced_at=?2 WHERE id=?1 AND updated_at=?3 AND id NOT LIKE 'demo-%'"),"float"=>("UPDATE float_records SET sync_status='SYNCED',last_synced_at=?2 WHERE id=?1 AND id NOT LIKE 'demo-%'","UPDATE float_records SET sync_status='SYNCED',last_synced_at=?2 WHERE id=?1 AND updated_at=?3 AND id NOT LIKE 'demo-%'"),_=>return Err("Invalid sync table".into())};
    let c = store.0.lock().map_err(|e| e.to_string())?;
    let tx = c.unchecked_transaction().map_err(|e| e.to_string())?;
    let when = stamp();
    for id in ids {
        if let Some(version) = versions.as_ref().and_then(|m| m.get(&id)) {
            tx.execute(sql.1, params![id, when, version])
                .map_err(|e| e.to_string())?;
        } else {
            tx.execute(sql.0, params![id, when])
                .map_err(|e| e.to_string())?;
        }
    }
    tx.commit().map_err(|e| e.to_string())
}

pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let path = db(&app.handle())?;
            let conn = Connection::open(path)?;
            init(&conn)?;
            app.manage(Store(Mutex::new(conn)));
            Ok(())
        });
    #[cfg(debug_assertions)]
    let builder = builder.invoke_handler(tauri::generate_handler![
        list_caisse,
        list_float,
        list_deleted,
        get_subscription,
        cache_subscription,
        bind_sync_owner,
        save_caisse,
        delete_caisse,
        save_float,
        delete_float,
        seed_demo,
        clear_local,
        mark_synced
    ]);
    #[cfg(not(debug_assertions))]
    let builder = builder.invoke_handler(tauri::generate_handler![
        list_caisse,
        list_float,
        list_deleted,
        get_subscription,
        cache_subscription,
        bind_sync_owner,
        save_caisse,
        delete_caisse,
        save_float,
        delete_float,
        clear_local,
        mark_synced
    ]);
    builder
        .run(tauri::generate_context!())
        .expect("failed to run Digi-Caisse");
}
