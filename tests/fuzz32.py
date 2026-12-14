import os
import random
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE','http://localhost:8765/')
random.seed(7)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("try{localStorage.clear()}catch(e){}")
    pg.goto(BASE+'?ads=off');pg.wait_for_timeout(600)
    for run in range(3):
        for sel in ['#ov [data-a=start]','#ov [data-a=retry]','#ov [data-a=resume]']:
            if pg.locator(sel).count() and pg.locator(sel).is_visible():pg.click(sel);break
        pg.wait_for_timeout(400);box=pg.locator('#cv').bounding_box()
        for i in range(120):
            x=box['x']+random.uniform(0.1,0.9)*box['width'];y=box['y']+random.uniform(0.1,0.9)*box['height']
            pg.mouse.move(x,y,steps=2)
            if i%2==0:pg.mouse.down()
            else:pg.mouse.up()
            if i%15==0:pg.mouse.click(x,y,button='right')
            if i%25==0:pg.keyboard.press('Space')
            k=random.choice(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowRight']);pg.keyboard.down(k);pg.wait_for_timeout(90);pg.keyboard.up(k)
        pg.mouse.up()
    print('errors',errs[:5]);b.close()
