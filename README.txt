BROTHERS EVENT - Vercel + MongoDB (step by step)

1. ZIP extract karo.
2. github.com par naya PRIVATE repository banao. Saari files upload karo (index.js bahar hi rahega; purana index.html delete karo).
3. vercel.com > Add New > Project > woh repository Import > Framework "Other" > Deploy.
   (Pehli baar site error degi, kyunki database abhi juda nahi hai.)
4. Vercel project > Storage (ya Marketplace) > MongoDB Atlas > Create > free plan >
   region Mumbai (ho to) > project se Connect. MONGODB_URI apne aap add hota hai.
5. Project > Settings > Environment Variables > Add:
   Name: ADMIN_PASS   Value: apna lamba strong password (12+ characters)
6. Deployments > latest > ... > Redeploy.
7. yoursite.vercel.app kholo. Passes apne aap database me ban jayenge.
8. yoursite.vercel.app/admin > login > passes ka stock aur price sahi karo (abhi 100 dummy stock hai),
   payment QR aur UPI check karo.
9. TEST: booking > WhatsApp > admin me Paid > ticket link > PDF save.
   Gate scanner sirf event date par VALID dikhata hai (19 = Sachet, 20 = Raj).

NOTE:
- Paid tickets bechne wali site ke liye Vercel ka Pro plan chahiye (free Hobby sirf non-commercial).
- UPI ID code me likhi hai (index.js). QR badlo to UPI ID bhi badlo.
- MONGODB_URI aur ADMIN_PASS kabhi GitHub par mat dalo.
