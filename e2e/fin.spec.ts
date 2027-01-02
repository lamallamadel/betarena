import { expect, test } from '@playwright/test';
import { call, fixtureLeague, listShared, signUp, writePrediction, writeShared } from './emulators';

test.use({ storageState: { cookies: [], origins: [] } });
test('ligue : conservation des deux tableaux, profil et rang en pièces', async ({page}, { project }) => {
    test.setTimeout(90000);
    const email = `ligue-${project.name}-${Date.now()}@exemple.ma`;
    const password = 'motdepasse1';
    const { uid,token } = await signUp(email,password);
    const pseudo = 'Amine'+project.name.slice(0,3);
    await call(token,'createProfile',{pseudo});
    const members = [uid,uid+'b',uid+'c'];
    const names = [pseudo,'Salma','Hamza'];
    await fixtureLeague(uid,{name:'Les Tangérois',code:'AMIS42',ownerId:uid,memberIds:members,
        members:Object.fromEntries(members.map((id,i)=>[id,{pseudo:names[i],points:[31,37,24][i],exact:i,winners:i+1,joinedAt:100,avatar:null}]))});
    for (const [i,id] of members.entries()) {
        const points = [47,33,39][i];
        await writeShared('fantasy_rankings/mock_'+id,{season:'mock',userId:id,pseudo:names[i],avatar:null,points:points+7,
            gameweeks:{before:{locked_at:50,number:13,points:7},after:{locked_at:200,number:14,points}}});
    }
    const [match] = await listShared('matches');
    await writePrediction(uid,match.id+'_1N2',{matchId:match.id,type:'1N2',selection:'1',amount:110,odd:2.1,status:'WON',gain:231,timestamp:Date.now()});
    await page.goto('/');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Mot de passe',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Se connecter',exact:true}).click();
    const body = page.locator('#contenu');
    await expect(body).toBeVisible();
    const values = async (index:number) => {
        const rows = body.locator('table').nth(index).locator('tbody tr');
        await expect(rows).toHaveCount(3);
        return rows.evaluateAll(rs=>rs.map(el=>{ const r = el as HTMLTableRowElement; return [r.cells[0].textContent,r.querySelector('bdi')?.textContent,r.cells[r.cells.length-1].textContent]; }));
    };
    await page.goto('/ligues/'+uid);
    const original = await values(0);
    await page.goto('/fantazia/classement?ligue='+uid);
    const fantasy = await values(0);
    expect(fantasy[0][2]).toBe('47');
    await page.goto('/ligues/'+uid+'?interface=nouvelle');
    await expect(body.locator('table')).toHaveCount(2);
    // Le classement des pronostics suit son podium, sous un seul titre ; Fantazia vient après
    expect(await values(0)).toEqual(original);
    expect(await values(1)).toEqual(fantasy);
    await expect(body.getByRole('heading',{name:'Pronostics de la ligue',exact:true})).toHaveCount(1);
    const capture = async (name:string) => {
        await page.evaluate(()=>document.fonts.ready);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBe(0);
        if (process.env.FANTAZIA_CAP) await page.screenshot({path:`/tmp/${project.name}-${name}.png`});
    };
    await capture('amis');
    await page.goto('/profil');
    await expect(body.locator('table')).toContainText('110 pièces');
    await expect(body.locator('table')).toContainText('×2,1');
    // Le gain se lit en entier : sur téléphone, le tableau le coupait
    const gain = body.getByText('+231').filter({visible:true});
    await expect(gain).toHaveCount(1);
    const box = (await gain.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await capture('moi');
    await page.goto('/fantazia/classement?ligue='+uid);
    expect(await values(0)).toEqual(fantasy);
    await capture('rangs');
    await page.goto('/classements?vue=joueurs');
    await expect(body.getByRole('heading',{name:'Les plus riches'})).toBeVisible();
    await expect(body).toContainText('pièces');
});
