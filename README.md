# Belge Asistanı

PDF belgelerden tarihleri, tutarları ve önemli ifadeleri otomatik bulan bir web uygulaması.

**Canlı demo:** https://belge-asistani-kader.vercel.app/

## Hangi sorunu çözüyor?

Fatura, sözleşme ve resmî yazılar uzun ve karmaşıktır. İnsanlar son ödeme tarihi veya toplam tutar gibi kritik bilgileri sayfalar arasında aramak zorunda kalır. Belge Asistanı bu bilgileri otomatik bulup, bulunduğu cümleyle birlikte listeler.

## Nasıl çalışır?
## Ekran görüntüleri

![Ana ekran](ekran1.png)

![Analiz sonuçları](ekran2.png)

![Çıkarılan metin](ekran3.png)

![Çıkarılan metin](ekran4.png)

1. Kullanıcı bir PDF seçer.
2. PDF.js kütüphanesi dosyadaki metni sayfa sayfa çıkarır.
3. Kural tabanlı analiz (regex ve anahtar kelime araması) tarihleri, tutarları ve önemli ifadeleri bulur.
4. Her bulgu, çevresindeki metinle birlikte gösterilir. Kullanıcı sonucu kendisi doğrulayabilir.

## Gizlilik

Dosya yalnızca kullanıcının tarayıcısında işlenir. Sunucuya gönderilmez, hiçbir yerde saklanmaz. Projede API anahtarı veya üçüncü taraf servis yoktur.

## Önemli not

Bu uygulama yapay zekâ kullanmaz. Sonuçlar desen aramasıyla üretilir ve hatalı veya eksik olabilir. Hukuki veya finansal karar vermek için kullanılmamalıdır. Önemli kararlardan önce orijinal belge kontrol edilmelidir.

## Kullanılan teknolojiler

- React, TypeScript, Vite
- PDF.js (`pdfjs-dist` 4.10.38)
- Vercel (yayın), GitHub (kaynak kod)

## Bilinen sınırlar

- Taranmış (resim hâlindeki) PDF'lerden metin çıkarılamaz. Bu sürümde OCR yoktur. Uygulama bu durumda kullanıcıyı uyarır.
- Tutar bulma yalnızca TL ve ₺ biçimlerini tanır.
- Tarih bulma `gg.aa.yyyy` biçimini tanır.

## Karşılaşılan sorunlar ve çözümleri

- **`a.toHex is not a function` hatası:** PDF.js'in en yeni sürümü bazı tarayıcılarda çöküyordu. Hatanın gerçek mesajını ekrana yazdırarak kaynağı buldum, kütüphaneyi 4.10.38 sürümüne sabitleyerek çözdüm.
- **Bozuk Türkçe metin:** Chrome'un otomatik çevirisi sayfadaki yazıyı bozuyordu. `index.html` içinde `lang="tr"` ve `translate="no"` ayarlayarak çözdüm.

## Yerelde çalıştırma

    npm install
    npm run dev

## Gelecek planları

- Belgeye soru sorma
- Sonuçları TXT veya PDF olarak dışa aktarma
- Birden fazla belge karşılaştırma
