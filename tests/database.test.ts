import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("PostgreSQL schema: payment replay is idempotent, fulfillment is preserved, duplicate payments rejected, public access denied", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon; create role authenticated; create role service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);",
    );
    // PGlite supplies native gen_random_uuid; Supabase's extension is installed by the real schema.
    const sql = (
      await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8")
    ).replace("create extension if not exists pgcrypto;", "");
    await db.exec(sql);
    const id = "a18f3b8e-679a-4e72-b52a-87ebdc0f608d";
    await db.query(
      "insert into orders(id,product,style,email,amount_cents,photo_path,access_hash,payment_nonce,plan_id) values($1,'digital','watercolor','test@example.com',2499,'private/photo.jpg','hash','nonce','plan_digital')",
      [id],
    );
    await db.query("select confirm_order_payment('evt_1',$1,'pay_1')", [id]);
    assert.equal(
      (
        await db.query<{ status: string }>(
          "select status from orders where id=$1",
          [id],
        )
      ).rows[0].status,
      "paid",
    );
    await db.query("update orders set status='completed' where id=$1", [id]);
    await db.query("select confirm_order_payment('evt_1',$1,'pay_1')", [id]);
    await db.query("select confirm_order_payment('evt_2',$1,'pay_1')", [id]);
    assert.equal(
      (
        await db.query<{ status: string }>(
          "select status from orders where id=$1",
          [id],
        )
      ).rows[0].status,
      "completed",
    );
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from payment_events",
        )
      ).rows[0].n,
      2,
    );
    await assert.rejects(
      db.query("select confirm_order_payment('evt_3',$1,'pay_2')", [id]),
    );
    await db.exec("set role anon;");
    await assert.rejects(db.query("select * from orders"));
    await assert.rejects(
      db.query("select confirm_order_payment('forged',$1,'pay_bad')", [id]),
    );
    await db.exec("reset role;");
    assert.equal(
      (
        await db.query<{ public: boolean }>(
          "select public from storage.buckets",
        )
      ).rows[0].public,
      false,
    );
  } finally {
    await db.close();
  }
});
test("PostgreSQL shared rate limiter expires windows and caps requests", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon; create role authenticated; create role service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);",
    );
    const sql = (
      await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8")
    ).replace("create extension if not exists pgcrypto;", "");
    await db.exec(sql);
    const consume = async () =>
      (
        await db.query<{ allowed: boolean }>(
          "select consume_rate_limit('ip-hash',2,900) allowed",
        )
      ).rows[0].allowed;
    assert.equal(await consume(), true);
    assert.equal(await consume(), true);
    assert.equal(await consume(), false);
    await db.exec(
      "update rate_limits set expires_at=now()-interval '1 second'",
    );
    assert.equal(await consume(), true);
  } finally {
    await db.close();
  }
});
