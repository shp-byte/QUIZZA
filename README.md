# QUIZZA – starter website

A Hebrew, RTL responsive starter for the QUIZZA interactive quiz platform.

## What is included
- Responsive home, quiz library and quiz editor.
- Catalog of the 29 activity types from the product brief.
- Quiz settings for individual/team play, host/timer pacing and scoring.
- Participant join flow with nickname and avatar selection.
- Demo lobby, sample play screen and results screen.
- Local draft persistence in the current browser.
- Optional Firebase modular SDK connection points for anonymous auth, Firestore rooms/participants and Storage rules.

## Important status
This is a **starter implementation / preview**, not a finished production multiplayer service. Without Firebase configuration, it runs in local preview mode and does not synchronize different devices. The sample game flow is illustrative; many activity types still need their dedicated interaction UI and scoring logic.

## Run locally
Because the app uses JavaScript modules, serve this folder through a local web server (not by double-clicking `index.html`). For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Connect Firebase
1. Open Firebase Console and select your project.
2. Add a Web App and copy its Firebase config.
3. Replace the placeholders in `firebase-config.js`.
4. In Firebase Authentication, enable **Anonymous** sign-in.
5. Create a Cloud Firestore database. **Do not enable Firebase Storage or upgrade the billing plan** for the current project.
6. Do not deploy the included starter Firestore rules. They are not production-ready and must be replaced with narrowly scoped rules after the data model and access flows are finalized.

The app currently uses Firebase anonymous authentication for participants and creates a room document plus participant documents. A production release should add host accounts, callable Cloud Functions for authoritative game state and scoring, schema validation, anti-spam controls, room membership checks, upload moderation, data retention rules, and tested security rules before use with real groups or students.

## Deploy to Firebase Hosting
Install Firebase CLI, sign in, run `firebase init hosting` in this folder if needed, then:

```bash
firebase deploy
```

Review the hosting and security configuration before deploying. Never share private service-account keys in the browser.


## Feature availability
- The live participant photo gallery is intentionally hidden from the activity picker until direct device-to-host transfer has been tested. Its activity definition remains in the code as a separate, feature-flagged module (`ENABLE_LIVE_GALLERY` in `app.js`).
- This does not block the other activity types or the rest of the site.
- No Firebase Storage dependency is part of this approach.


## חשבונות מנחים והפרדת חידונים
- מנחים נכנסים באמצעות Google Authentication.
- חידונים נשמרים בדפדפן תחת מפתח ייחודי למזהה המשתמש ב־Firebase Auth, כך שחשבונות שונים באותו דפדפן אינם משתמשים באותה ספרייה.
- כשכללי Firestore המתאימים מתפרסמים, החידונים נשמרים גם בנתיב הפרטי `users/{uid}/quizzes/{quizId}`.
- משתתפים יכולים להיכנס למסך הצטרפות ללא חשבון Google; חשבונות אנונימיים אינם מקבלים גישה לספריית המנחה.
- חידונים שנשמרו בגרסאות קודמות במפתח המקומי המשותף אינם מועתקים אוטומטית לחשבון חדש, כדי לא לשייך בטעות חידון של מנחה אחד למנחה אחר.
- יש להוסיף את הדומיין `shp-byte.github.io` אל Firebase Authentication > Settings > Authorized domains כדי לאפשר כניסה מ־GitHub Pages.
- הקובץ `firestore.rules` מאפשר גישה רק לחידונים של בעל החשבון וסוגר את שאר הנתיבים. העלאתו ל־GitHub אינה מפרסמת אותו ב־Firebase; יש לפרסם אותו ידנית ב־Firebase Console.
- כללי המשחק הרב־משתתפי עדיין סגורים עד שנבנה ונבדוק עבורם מודל הרשאות נפרד.


## העלאת תמונות לשאלות ולתשובות
- אפשר להעלות תמונת JPG, PNG או WebP מהמכשיר לשדה המדיה של השאלה, או בנפרד לכל אפשרות תשובה.
- לפני השימוש הראשון יש להגדיר בחלונית "הגדרת תמונות" את Cloud name ואת שם ה־Unsigned Upload Preset בחשבון Cloudinary.
- בקוד מתבצעת הקטנת תמונות עד 1400px והמרה ל־JPEG באיכות 82% לפני ההעלאה; הקובץ המקורי מוגבל ל־8MB בצד הדפדפן.
- העלאות משתמשות ב־Cloudinary Unsigned Upload API. יש להגביל ב־Upload Preset את `allowed_formats` ל־jpg,png,webp ולהגדיר `disallow_public_id` כדי למנוע בחירה חופשית של מזהי קבצים. שם ה־preset גלוי בדפדפן, ולכן יש להתייחס אליו כמידע ציבורי.
- התמונות נשמרות ב־Cloudinary ומקושרות לחידון באמצעות כתובות HTTPS. לכן הן אינן פרטיות לכל מי שמחזיק בקישור; אין להעלות תמונות שמזהות תלמידים או פרטים אישיים.
- Cloudinary Free כולל מכסה חודשית של 25 credits וללא צורך בכרטיס אשראי. אין לשדרג לתוכנית בתשלום עבור הפיילוט.
- הפיצ'ר אינו משתמש ב־Firebase Storage ואינו דורש הפעלת Blaze.
