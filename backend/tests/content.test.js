import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import sharp from "sharp";
import { createImageMaintenanceRepository } from "../src/modules/media/imageMaintenanceRepository.js";
import { createImageMaintenanceService } from "../src/modules/media/imageMaintenanceService.js";
import { createImageRepository } from "../src/modules/media/imageRepository.js";
import { createJwtContext } from "./helpers/jwtContext.js";
import { finishTestLogin } from "./helpers/mfaLogin.js";

const validFeesV1 = {
  sectionTitle: "Inversión en tu formación",
  homeCardTitle: "Nuestros Servicios",
  currency: "S/",
  items: [
    { label: "Inscripción", amount: 110 },
    { label: "Matrícula", amount: 120 },
    { label: "Mensualidad", amount: 220 },
  ],
  footnote: "Tarifas vigentes 2027.",
};

const validFeesV2 = {
  ...validFeesV1,
  items: [
    { label: "Inscripción", amount: 130 },
    { label: "Matrícula", amount: 140 },
    { label: "Mensualidad", amount: 250 },
  ],
  footnote: "Actualización segundo semestre.",
};

test("Contenido institucional: permisos solo admin, esquemas estrictos, borradores, publicación, historial y restauración", async () => {
  const ctx = await createJwtContext();
  const createdKeys = ["admissions.fees", "site.contact", "home.stats"];
  const adminIds = [];
  const imageIds = [];

  try {
    const adminSession = await ctx.login();

    async function createActiveStaff(name, email, role) {
      const regRes = await ctx.request(
        "/register",
        { name, email, role, ...(await ctx.proof(adminSession)) },
        adminSession,
      );
      assert.equal(regRes.status, 201);
      const invited = (await regRes.json()).data;
      adminIds.push(invited.admin.id);
      const password = randomBytes(24).toString("hex");
      const actRes = await ctx.request("/activate", { token: invited.activationToken, password });
      assert.equal(actRes.status, 200);
      const begin = await ctx.request("/login", { email, password });
      return ctx.read(await finishTestLogin(begin, ctx.request, ctx.db, ctx.config, email));
    }

    const admissionsSession = await createActiveStaff(
      "Responsable Admisión",
      "content-admision@example.test",
      "admissions",
    );
    const eventsSession = await createActiveStaff(
      "Operador Eventos",
      "content-eventos@example.test",
      "events",
    );

    const api = (session, path, method = "GET", input) =>
      ctx.app.request("/api/v1/admin/content" + path, {
        method,
        headers: {
          Authorization: "Bearer " + session.accessToken,
          "Content-Type": "application/json",
          "X-IPC-Client": "admin",
          "X-CSRF-Token": session.csrf,
        },
        ...(input !== undefined && { body: JSON.stringify(input) }),
      });

    // 1. Sin sesión -> 401; roles admissions y events -> 403
    assert.equal((await ctx.app.request("/api/v1/admin/content")).status, 401);
    for (const denied of [admissionsSession, eventsSession]) {
      assert.equal((await api(denied, "")).status, 403);
      assert.equal((await api(denied, "/admissions.fees")).status, 403);
      assert.equal(
        (await api(denied, "/admissions.fees", "PATCH", { version: 0, data: validFeesV1 })).status,
        403,
      );
      assert.equal(
        (await api(denied, "/admissions.fees/publish", "POST", { version: 0, data: validFeesV1 }))
          .status,
        403,
      );
      assert.equal((await api(denied, "/admissions.fees/revisions")).status, 403);
    }

    // 2. Público vacío inicialmente y 404 para bloque sin publicar o inexistente
    const initialPublic = await ctx.app.request("/api/v1/content");
    assert.equal(initialPublic.status, 200);
    // El sitio lo consulta a menudo: se revalida siempre y sin cambios responde 304.
    assert.equal(initialPublic.headers.get("cache-control"), "no-cache");
    const initialEtag = initialPublic.headers.get("etag");
    assert.ok(initialEtag);
    assert.deepEqual((await initialPublic.json()).data.blocks, {});
    const unchanged = await ctx.app.request("/api/v1/content", {
      headers: { "If-None-Match": initialEtag },
    });
    assert.equal(unchanged.status, 304);
    assert.equal((await ctx.app.request("/api/v1/content/admissions.fees")).status, 404);
    assert.equal((await ctx.app.request("/api/v1/content/bloque.desconocido")).status, 404);

    // 3. Catálogo completo para admin + filtro por sección
    const listRes = await api(adminSession, "");
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()).data;
    assert.equal(listData.items.length, 15);
    assert.equal(listData.counts.all, 15);
    assert.equal(listData.counts.alumni, 2);
    assert.equal(listData.counts.studentLife, 3);
    assert.equal(listData.counts.published, 0);
    assert.equal(listData.items.find((b) => b.key === "admissions.fees").status, "default");

    const filteredRes = await api(adminSession, "?section=admissions");
    assert.equal(filteredRes.status, 200);
    assert.equal((await filteredRes.json()).data.items.length, 2);
    assert.equal((await api(adminSession, "?section=invalida")).status, 422);
    assert.equal((await api(adminSession, "/no.existe")).status, 404);

    // 4. Validación estricta por bloque (campos extra, URL insegura, conteo exacto)
    const extraFieldRes = await api(adminSession, "/admissions.fees", "PATCH", {
      version: 0,
      data: { ...validFeesV1, hacked: true },
    });
    assert.equal(extraFieldRes.status, 422);

    // Límite de cuerpo de 64 KiB (A-01): 20 KiB llega a validación, 70 KiB se rechaza
    for (const [size, expected] of [
      [20 * 1024, 422],
      [70 * 1024, 413],
    ]) {
      const response = await api(adminSession, "/admissions.fees", "PATCH", {
        version: 0,
        data: { ...validFeesV1, padding: "a".repeat(size) },
      });
      assert.equal(response.status, expected);
    }

    const unsafeUrlRes = await api(adminSession, "/site.contact", "PATCH", {
      version: 0,
      data: {
        address: "Jr. Dos de Mayo 1390",
        mapsUrl: "javascript:alert(1)",
        headerSchedule: "Lunes a Viernes",
        scheduleDays: "Lunes a Viernes",
        scheduleHours: "8:30 a. m. - 10:30 p. m.",
        shiftsLabel: "Mañana, Tarde y Noche",
        phone: "946795283",
        whatsappNumber: "51946795283",
        email: "",
        q10Url: "https://site2.q10.com/",
        facebookUrl: "",
        instagramUrl: "",
        tiktokUrl: "",
      },
    });
    assert.equal(unsafeUrlRes.status, 422);

    const wrongStatsCountRes = await api(adminSession, "/home.stats", "PATCH", {
      version: 0,
      data: {
        items: [{ value: 500, prefix: "+", suffix: "", description: "Estudiantes" }],
      },
    });
    assert.equal(wrongStatsCountRes.status, 422);

    // 5. Carrera concurrente al crear el primer borrador (version: 0) -> uno 200, otro 409
    const [raceA, raceB] = await Promise.all([
      api(adminSession, "/admissions.fees", "PATCH", { version: 0, data: validFeesV1 }),
      api(adminSession, "/admissions.fees", "PATCH", { version: 0, data: validFeesV1 }),
    ]);
    const raceStatuses = [raceA.status, raceB.status].sort();
    assert.deepEqual(raceStatuses, [200, 409]);
    const winnerRes = raceA.status === 200 ? raceA : raceB;
    const draftBlock = (await winnerRes.json()).data;
    assert.equal(draftBlock.version, 1);
    assert.equal(draftBlock.status, "draft");
    assert.equal(draftBlock.isPublished, false);
    assert.equal(draftBlock.hasDraftChanges, true);

    // El borrador NO es visible en la API pública
    assert.deepEqual((await (await ctx.app.request("/api/v1/content")).json()).data.blocks, {});
    assert.equal((await ctx.app.request("/api/v1/content/admissions.fees")).status, 404);

    // 6. Publicar borrador -> crea revisión #1 y expone en público
    const pub1Res = await api(adminSession, "/admissions.fees/publish", "POST", {
      version: draftBlock.version,
      summary: "Primera publicación oficial",
    });
    assert.equal(pub1Res.status, 200);
    const pub1 = (await pub1Res.json()).data;
    assert.equal(pub1.block.status, "published");
    assert.equal(pub1.block.publishedVersion, 1);
    assert.equal(pub1.block.hasDraftChanges, false);
    assert.equal(pub1.revision.revisionNumber, 1);
    assert.equal(pub1.revision.summary, "Primera publicación oficial");

    // Publicar cambia la ETag: quien tenía la versión anterior recibe el contenido nuevo.
    const afterPublish = await ctx.app.request("/api/v1/content", {
      headers: { "If-None-Match": initialEtag },
    });
    assert.equal(afterPublish.status, 200);
    assert.notEqual(afterPublish.headers.get("etag"), initialEtag);
    const publicAfterV1 = (await afterPublish.json()).data;
    assert.equal(publicAfterV1.blocks["admissions.fees"].items[0].amount, 110);
    const singlePublic = (await (await ctx.app.request("/api/v1/content/admissions.fees")).json())
      .data;
    assert.equal(singlePublic.publishedVersion, 1);
    assert.equal(singlePublic.data.footnote, "Tarifas vigentes 2027.");

    // 7. Guardar nuevo borrador sobre bloque publicado mantiene v1 en vivo; descartar revierte el borrador
    const draft2Res = await api(adminSession, "/admissions.fees", "PATCH", {
      version: pub1.block.version,
      data: {
        ...validFeesV1,
        footnote: "Borrador interno sin publicar",
      },
    });
    assert.equal(draft2Res.status, 200);
    const draft2 = (await draft2Res.json()).data;
    assert.equal(draft2.hasDraftChanges, true);
    assert.equal(draft2.draftData.footnote, "Borrador interno sin publicar");
    assert.equal(draft2.publishedData.footnote, "Tarifas vigentes 2027.");

    // Público sigue viendo v1 intacta
    const stillV1 = (await (await ctx.app.request("/api/v1/content/admissions.fees")).json()).data;
    assert.equal(stillV1.data.footnote, "Tarifas vigentes 2027.");

    // Descartar borrador devuelve el borrador a lo publicado y bloquea repetirlo (409)
    const discardRes = await api(adminSession, "/admissions.fees/discard-draft", "POST", {
      version: draft2.version,
    });
    assert.equal(discardRes.status, 200);
    const discarded = (await discardRes.json()).data;
    assert.equal(discarded.hasDraftChanges, false);
    assert.equal(discarded.draftData.footnote, "Tarifas vigentes 2027.");

    const discardAgain = await api(adminSession, "/admissions.fees/discard-draft", "POST", {
      version: discarded.version,
    });
    assert.equal(discardAgain.status, 409);

    // 8. Publicar directamente v2 con payload inline
    const pub2Res = await api(adminSession, "/admissions.fees/publish", "POST", {
      version: discarded.version,
      data: validFeesV2,
      summary: "Ajuste segundo semestre",
    });
    assert.equal(pub2Res.status, 200);
    const pub2 = (await pub2Res.json()).data;
    assert.equal(pub2.block.publishedVersion, 2);
    assert.equal(pub2.revision.revisionNumber, 2);

    // Versión obsoleta al publicar -> 409
    assert.equal(
      (
        await api(adminSession, "/admissions.fees/publish", "POST", {
          version: discarded.version,
          data: validFeesV1,
        })
      ).status,
      409,
    );

    // 9. Historial paginado y restauración (restaurar #1 crea revisión #3 con restoredFromRevision: 1)
    const revListRes = await api(adminSession, "/admissions.fees/revisions?page=1");
    assert.equal(revListRes.status, 200);
    const revList = (await revListRes.json()).data;
    assert.equal(revList.total, 2);
    assert.equal(revList.items[0].revisionNumber, 2);
    assert.equal(revList.items[0].isCurrentPublished, true);
    assert.equal(revList.items[1].revisionNumber, 1);
    assert.equal(revList.items[1].isCurrentPublished, false);

    assert.equal(
      (
        await api(adminSession, "/admissions.fees/revisions/99/restore", "POST", {
          version: pub2.block.version,
        })
      ).status,
      404,
    );

    const restoreRes = await api(adminSession, "/admissions.fees/revisions/1/restore", "POST", {
      version: pub2.block.version,
      summary: "Volver a tarifas iniciales",
    });
    assert.equal(restoreRes.status, 200);
    const restored = (await restoreRes.json()).data;
    assert.equal(restored.block.publishedVersion, 3);
    assert.equal(restored.block.revisionCount, 3);
    assert.equal(restored.revision.revisionNumber, 3);
    assert.equal(restored.revision.restoredFromRevision, 1);
    assert.equal(restored.block.publishedData.items[0].amount, 110);

    const publicRestored = (await (await ctx.app.request("/api/v1/content/admissions.fees")).json())
      .data;
    assert.equal(publicRestored.publishedVersion, 3);
    assert.equal(publicRestored.data.items[0].amount, 110);

    // 10. Auditoría completa sin secretos y con targetId del bloque
    const audits = await ctx.db.auditLog.findMany({
      where: { targetId: pub1.block.id },
      orderBy: { createdAt: "asc" },
    });
    const actions = audits.map((entry) => entry.action);
    assert.ok(actions.includes("content.draft_saved"));
    assert.ok(actions.includes("content.published"));
    assert.ok(actions.includes("content.draft_discarded"));
    assert.ok(actions.includes("content.restored"));

    // 11. Protección de medios referenciados por bloques publicados y por revisiones históricas
    const publishedImgId = randomUUID();
    const historicalImgId = randomUUID();
    imageIds.push(publishedImgId, historicalImgId);
    const oldDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    await ctx.db.image.createMany({
      data: [
        { id: publishedImgId, storageKey: publishedImgId + ".webp", orphanedAt: oldDate },
        { id: historicalImgId, storageKey: historicalImgId + ".webp", orphanedAt: oldDate },
      ],
    });
    await ctx.db.contentBlock.update({
      where: { id: pub1.block.id },
      data: { publishedMediaIds: [publishedImgId] },
    });
    await ctx.db.contentRevision.update({
      where: { blockId_revisionNumber: { blockId: pub1.block.id, revisionNumber: 1 } },
      data: { mediaIds: [historicalImgId] },
    });

    const imageRepo = createImageRepository(ctx.db);
    assert.equal(await imageRepo.isPublished(publishedImgId), true);
    assert.equal(await imageRepo.isPublished(historicalImgId), false);

    let removedKeys = 0;
    const maintenance = createImageMaintenanceService(
      createImageMaintenanceRepository(ctx.db),
      {
        remove: async () => {
          removedKeys += 1;
        },
        oldKeys: async () => [],
      },
      { retentionDays: 7 },
    );
    await maintenance.cleanup(new Date());
    assert.equal(removedKeys, 0);
    const remainingImages = await ctx.db.image.findMany({
      where: { id: { in: [publishedImgId, historicalImgId] } },
    });
    assert.equal(remainingImages.length, 2);
    assert.equal(remainingImages[0].orphanedAt, null);
    assert.equal(remainingImages[1].orphanedAt, null);
  } finally {
    await ctx.db.auditLog.deleteMany({
      where: { action: { startsWith: "content." } },
    });
    await ctx.db.contentBlock.deleteMany({ where: { key: { in: createdKeys } } });
    if (imageIds.length) await ctx.db.image.deleteMany({ where: { id: { in: imageIds } } });
    if (adminIds.length) await ctx.db.admin.deleteMany({ where: { id: { in: adminIds } } });
    await ctx.db.$disconnect();
  }
});

test("Contenido Etapa 2: equipo con foto subida local (privada en borrador, pública al publicar, protegida en historial) y validación de egresados", async () => {
  const ctx = await createJwtContext();
  const keys = ["about.team", "alumni.graduates"];
  const imageIds = [];

  try {
    const adminSession = await ctx.login();
    const headers = {
      Authorization: "Bearer " + adminSession.accessToken,
      "X-IPC-Client": "admin",
      "X-CSRF-Token": adminSession.csrf,
    };

    const pixels = await sharp({
      create: { width: 48, height: 48, channels: 3, background: "navy" },
    })
      .png()
      .toBuffer();

    const uploadBody = new FormData();
    uploadBody.append("image", new File([pixels], "docente.png", { type: "image/png" }));
    const uploadRes = await ctx.app.request("/api/v1/admin/images", {
      method: "POST",
      headers,
      body: uploadBody,
    });
    assert.equal(uploadRes.status, 201);
    const photoUrl = (await uploadRes.json()).data.imageUrl;
    const photoId = photoUrl.split("/").pop();
    imageIds.push(photoId);

    const api = (path, method = "GET", input) =>
      ctx.app.request("/api/v1/admin/content" + path, {
        method,
        headers: { ...headers, "Content-Type": "application/json" },
        ...(input !== undefined && { body: JSON.stringify(input) }),
      });

    // Rechaza año inválido y URL insegura en egresados
    const badGrad = await api("/alumni.graduates", "PATCH", {
      version: 0,
      data: {
        intro: "Nuestros egresados destacados.",
        items: [
          {
            name: "Ana Torres",
            description: "Contadora senior en empresa regional",
            year: "22",
            photoUrl: "javascript:alert(1)",
          },
        ],
      },
    });
    assert.equal(badGrad.status, 422);

    // Guardar borrador de about.team con foto local -> sigue privada (404 público)
    const teamV1 = {
      intro: "Plana docente con trayectoria comprobada.",
      members: [
        {
          name: "Rosa Delgado",
          profession: "Contadora Pública",
          position: "Directora Académica",
          description: "Más de 15 años formando profesionales técnicos.",
          photoUrl,
          subjects: ["Contabilidad General", "Auditoría"],
        },
      ],
    };
    const draftRes = await api("/about.team", "PATCH", { version: 0, data: teamV1 });
    assert.equal(draftRes.status, 200);
    const draftBlock = (await draftRes.json()).data;
    assert.equal((await ctx.app.request(photoUrl)).status, 404);

    // Publicar v1 -> foto pasa a ser pública (200)
    const pub1Res = await api("/about.team/publish", "POST", {
      version: draftBlock.version,
      summary: "Foto real de directora",
    });
    assert.equal(pub1Res.status, 200);
    const pub1 = (await pub1Res.json()).data;
    assert.equal((await ctx.app.request(photoUrl)).status, 200);

    // Publicar v2 quitando la foto -> foto deja de ser pública (404) pero queda protegida en historial restaurable
    const pub2Res = await api("/about.team/publish", "POST", {
      version: pub1.block.version,
      data: {
        ...teamV1,
        members: [{ ...teamV1.members[0], photoUrl: "" }],
      },
      summary: "Retiro temporal de foto",
    });
    assert.equal(pub2Res.status, 200);
    assert.equal((await ctx.app.request(photoUrl)).status, 404);

    // Simular antigüedad de 10 días: el mantenimiento NO debe eliminar la foto de la revisión #1
    await ctx.db.image.update({
      where: { id: photoId },
      data: { orphanedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
    });
    let removed = 0;
    const maintenance = createImageMaintenanceService(
      createImageMaintenanceRepository(ctx.db),
      {
        remove: async () => {
          removed += 1;
        },
        oldKeys: async () => [],
      },
      { retentionDays: 7 },
    );
    await maintenance.cleanup(new Date());
    assert.equal(removed, 0);
  } finally {
    await ctx.db.auditLog.deleteMany({ where: { action: { startsWith: "content." } } });
    await ctx.db.contentBlock.deleteMany({ where: { key: { in: keys } } });
    if (imageIds.length) await ctx.db.image.deleteMany({ where: { id: { in: imageIds } } });
    await ctx.db.$disconnect();
  }
});

test("Contenido: hero y galerías exigen foto (Biblioteca o base) y publican imágenes", async () => {
  const ctx = await createJwtContext();
  const imageIds = [];
  try {
    await ctx.db.contentBlock.deleteMany({
      where: { key: { in: ["home.hero", "studentLife.activities", "studentLife.infrastructure"] } },
    });
    const session = await ctx.login();
    const headers = {
      Authorization: "Bearer " + session.accessToken,
      "X-IPC-Client": "admin",
      "X-CSRF-Token": session.csrf,
    };
    const api = (path, method = "GET", input) =>
      ctx.app.request("/api/v1/admin/content" + path, {
        method,
        headers: { ...headers, "Content-Type": "application/json" },
        ...(input !== undefined && { body: JSON.stringify(input) }),
      });

    const hero = (await (await api("/home.hero")).json()).data;
    assert.equal(hero.status, "default");
    assert.equal(hero.draftData.slides[0].preset, "hero-campus");

    const noPhoto = await api("/home.hero", "PATCH", {
      version: 0,
      data: { ...hero.draftData, slides: [{ imageUrl: "", preset: "", alt: "" }] },
    });
    assert.equal(noPhoto.status, 422);
    assert.ok((await noPhoto.json()).error.fields["data.slides.0.imageUrl"]);

    const badPreset = await api("/home.hero", "PATCH", {
      version: 0,
      data: { ...hero.draftData, slides: [{ imageUrl: "", preset: "otro", alt: "" }] },
    });
    assert.equal(badPreset.status, 422);

    const badCrop = await api("/home.hero", "PATCH", {
      version: 0,
      data: {
        ...hero.draftData,
        slides: [{ ...hero.draftData.slides[0], imageCrop: { x: 120, y: 50, zoom: 1 } }],
      },
    });
    assert.equal(badCrop.status, 422);

    const pixels = await sharp({
      create: { width: 16, height: 16, channels: 3, background: "white" },
    })
      .png()
      .toBuffer();
    const body = new FormData();
    body.append("image", new File([pixels], "hero.png", { type: "image/png" }));
    const uploaded = await ctx.app.request("/api/v1/admin/images", {
      method: "POST",
      headers,
      body,
    });
    const imageUrl = (await uploaded.json()).data.imageUrl;
    imageIds.push(imageUrl.split("/").pop());
    assert.equal((await ctx.app.request(imageUrl)).status, 404);

    const published = await api("/home.hero/publish", "POST", {
      version: 0,
      data: {
        ...hero.draftData,
        slides: [
          { imageUrl, preset: "", alt: "Fachada nueva", imageCrop: { x: 70, y: 30, zoom: 1.2 } },
          hero.draftData.slides[1],
        ],
      },
    });
    assert.equal(published.status, 200);
    assert.equal((await ctx.app.request(imageUrl)).status, 200);
    const publicHero = await ctx.app.request("/api/v1/content/home.hero");
    const publicSlide = (await publicHero.json()).data.data.slides[0];
    assert.equal(publicSlide.imageUrl, imageUrl);
    assert.deepEqual(publicSlide.imageCrop, { x: 70, y: 30, zoom: 1.2 });

    const deleteInUse = await ctx.app.request(
      imageUrl.replace("/api/v1/media/", "/api/v1/admin/images/"),
      { method: "DELETE", headers },
    );
    assert.equal(deleteInUse.status, 409);

    // Retirada de la portada, sigue protegida por la revisión restaurable.
    const republished = await api("/home.hero/publish", "POST", {
      version: 1,
      data: hero.draftData,
    });
    assert.equal(republished.status, 200);
    const deleteInHistory = await ctx.app.request(
      imageUrl.replace("/api/v1/media/", "/api/v1/admin/images/"),
      { method: "DELETE", headers },
    );
    assert.equal(deleteInHistory.status, 409);
    assert.deepEqual((await deleteInHistory.json()).error.details.usages, [
      { type: "revision", label: "Portada principal (hero)" },
    ]);

    const infra = (await (await api("/studentLife.infrastructure")).json()).data;
    const tooFew = await api("/studentLife.infrastructure", "PATCH", {
      version: 0,
      data: { ...infra.draftData, items: infra.draftData.items.slice(0, 3) },
    });
    assert.equal(tooFew.status, 422);
    assert.equal(
      (await api("/studentLife.activities/publish", "POST", { version: 0 })).status,
      200,
    );
  } finally {
    await ctx.db.contentBlock.deleteMany({
      where: { key: { in: ["home.hero", "studentLife.activities", "studentLife.infrastructure"] } },
    });
    if (imageIds.length) await ctx.db.image.deleteMany({ where: { id: { in: imageIds } } });
    await ctx.db.$disconnect();
  }
});
