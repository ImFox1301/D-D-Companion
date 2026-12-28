import { createApp } from "../server/app";
import { it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { initial } from "../src/rules";
it("Две локации с независимыми боями, награда, голосование и удаление кампании", async () => {
  const app = await createApp();
  try {
    async function post(
      cookie: string,
      path: string,
      body: object,
      status = 200,
    ) {
      const r = await app.inject({
        method: "POST",
        url: "/api/" + path,
        headers: { cookie },
        payload: body,
      });
      expect(r.statusCode, r.body).toBe(status);
      return r.json();
    }
    async function account(login: string) {
      const r = await app.inject({
        method: "POST",
        url: "/api/register",
        payload: {
          login,
          firstName: login,
          lastName: "Тест",
          gender: "other",
          password: "testing12345",
          confirm: "testing12345",
        },
      });
      const cookie = "md_session=" + r.cookies[0].value;
      const { draft } = await post(cookie, "draft", {});
      const {
        characters: [h],
      } = await post(cookie, "characters", {
        ...initial,
        classId: login === "bob" ? "wizard" : "fighter",
        firstName: login,
        lastName: "Тест",
        revision: draft.revision,
      });
      return { h, cookie, uid: r.json().user.id };
    }
    const [master, a, b] = await Promise.all(
      ["owner", "alice", "bob"].map(account),
    );
    const { id: roomId } = await post(master.cookie, "rooms", {
      action: "create",
      name: "Тест",
      private: false,
    });
    const run = (who: typeof a, action: string, cmd = {}, status = 200) =>
      post(who.cookie, "rooms", { roomId, action, ...cmd }, status);

    for (const p of [a, b]) await run(p, "join", { characterId: p.h.id });
    const ids = [randomUUID(), randomUUID()];
    for (const [i, who] of [a, b].entries()) {
      const location = i ? "Башня" : "Лес";
      await run(master, "battle", {
        id: ids[i],
        op: "save",
        location,
        title: "Волки",
        monsters: ["wolf"],
      });
      await run(master, "place", {
        op: "move",
        path: location,
        userId: who.uid,
      });
    }
    const start = (i: number) =>
      run(master, "battle", { op: "start", id: ids[i], revision: 0 });
    await start(0);
    await run(master, "place", { op: "move", path: "Башня", userId: "*" }, 409);
    const id = randomUUID();
    const outcome = {
      text: "Монеты",
      hp: -2,
      items: [{ qty: 3, item: "gp", threshold: 1 }],
    };
    await run(master, "check", {
      op: "save",
      id,
      spec: {
        title: "Тайник",
        location: "Башня",
        description: "Золото",
        private: true,
        formula: "1к20+4",
        mode: "check",
        stat: 1,
        dc: 1,
        tiers: [],
        success: outcome,
        failure: outcome,
      },
    });
    await run(master, "check", { op: "start", id });
    const read = () => run(b, "read");
    const me = (room: any) => room.members.find((m: any) => m.userId === b.uid);
    const room = await read();
    await run(b, "economy", {
      id: randomUUID(),
      op: "prepare",
      prepared: ["armor"],
    });
    const gold = me(room).wallet.gp;
    await run(b, "check", {
      op: "rollSelf",
      heroId: b.h.id,
      id,
      revision: room.challenges[0].revision,
    });
    expect(me(await read()).wallet.gp).toEqual(gold + 3);
    expect(
      (await start(1)).battles.filter((x: any) => x.phase === "active"),
    ).toHaveLength(2);
    expect((await read()).battles).toHaveLength(1);
    const ac = me(room).character.ac;
    let fight = (await read()).battles[0];
    const step = async (who: typeof b, op: string, args = {}) => {
      const state = await run(who, "battle", {
        id: ids[1],
        revision: fight.revision,
        op,
        ...args,
      });
      fight = state.battles.find((x: any) => x.id === ids[1]);
      return state;
    };
    if (fight.fighters[fight.index].id !== b.h.id) await step(master, "end");
    const cast = () =>
      step(b, "request", {
        actionType: "cast",
        spell: "armor",
        target: b.h.id,
        mode: "normal",
        digital: true,
      });
    expect(me(await cast()).character.ac).toBe(ac + 3);
    expect(fight.fighters.find((x: any) => x.id === b.h.id).ac).toBe(ac + 3);
    expect(me(await step(master, "undo")).character.ac).toBe(ac);
    await cast();
    for (const id of ids) {
      const fight = (await run(master, "read")).battles.find(
        (x: any) => x.id === id,
      );
      await run(master, "battle", {
        op: "delete",
        id,
        revision: fight.revision,
      });
    }
    await run(master, "check", { op: "cancel", id });
    expect(me(await read()).wallet.gp).toEqual(gold);
    expect(me(await read()).character.ac).toBe(ac);
    await run(b, "economy", {
      id: randomUUID(),
      op: "spendSlot",
      spell: "armor",
    });
    expect(me(await read()).character.ac).toBe(ac + 3);
    const day = { day: room.day, rests: room.rests };
    await run(a, "rest", { op: "long", ...day }, 403);
    expect(
      (await run(master, "previewHitDie", { heroId: b.h.id })).roll,
    ).toBeLessThanOrEqual(6);
    const vote = async () =>
      (await run(b, "voteRest", { op: "start", count: 1, ...day })).restVote.id;
    await run(a, "voteRest", { op: "no", voteId: await vote(), ...day });
    expect(me(await read()).bag.spentDice ?? 0).toBe(0);
    const done = await run(a, "voteRest", {
      op: "yes",
      voteId: await vote(),
      ...day,
    });
    expect(me(done).character.ac).toBe(ac);
    expect(done.rests).toBe(1);
    expect(me(done).bag.spentDice).toBe(1);
    await run(a, "deleteRoom", { confirm: "Тест" }, 403);
    await run(master, "deleteRoom", { confirm: "Тест" });
    await run(b, "read", {}, 404);
  } finally {
    await app.close();
  }
});
