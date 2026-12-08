  // single-administrator policy: no second admin can be invited or created, by any route
  const inv = await call("POST", "/admin/admins/invite", { token: admin, body: { email: "second@example.test", permissions: ["users.read"] } });
  assert.equal(inv.status, 403); assert.equal(inv.json.error.code, "SINGLE_ADMIN");
  const acc = await call("POST", "/admin/auth/accept-invite", { body: { token: "x".repeat(40), name: "Second", password: PW, confirm_password: PW } });
  assert.equal(acc.status, 403); assert.equal(acc.json.error.code, "SINGLE_ADMIN");
  assert.equal((await call("GET", "/admin/admins", { token: admin })).json.admins.length, 1);