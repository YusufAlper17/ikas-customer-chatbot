# Katkıda Bulunma Rehberi

Bu projeye katkıda bulunmak istediğiniz için teşekkürler! Bu belge, katkı sürecini kolaylaştırmak için hazırlanmıştır.

## Geliştirme Ortamı Kurulumu

1. Projeyi klonlayın:
```bash
git clone https://github.com/your-username/your-repo.git
cd your-repo
```

2. Bağımlılıkları yükleyin:
```bash
pnpm install
```

3. Ortam değişkenlerini ayarlayın:
```bash
cp .env.example .env.local
# .env.local dosyasını düzenleyin ve gerekli değerleri girin
```

4. Prisma veritabanını başlatın:
```bash
pnpm prisma:init
```

5. GraphQL tiplerini oluşturun:
```bash
pnpm codegen
```

6. Geliştirme sunucusunu başlatın:
```bash
pnpm dev
```

## Katkı Süreci

1. **Fork yapın**: Projeyi fork edin
2. **Branch oluşturun**: Yeni bir feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. **Değişikliklerinizi yapın**: Kodunuzu yazın ve test edin
4. **Commit yapın**: Anlamlı commit mesajları kullanın (Conventional Commits formatı)
5. **Push yapın**: Branch'inizi push edin (`git push origin feature/amazing-feature`)
6. **Pull Request açın**: GitHub'da bir Pull Request oluşturun

## Commit Mesajları

Conventional Commits formatını kullanın:

- `feat:` Yeni özellik
- `fix:` Hata düzeltmesi
- `docs:` Dokümantasyon değişiklikleri
- `style:` Kod formatı (linter, prettier)
- `refactor:` Kod refaktörü
- `test:` Test ekleme veya düzeltme
- `chore:` Build süreci veya yardımcı araçlar

Örnek:
```
feat(auth): add token refresh mechanism
fix(api): resolve order fetching timeout issue
docs(readme): update setup instructions
```

## Kod Standartları

- TypeScript strict mode kullanılmalı
- ESLint kurallarına uyulmalı (`pnpm lint` hatasız olmalı)
- Prettier formatına uyulmalı
- Yeni özellikler için uygun testler yazılmalı
- Kod yorumları İngilizce olmalı

## Test Etme

Değişikliklerinizi test etmek için:

```bash
# Linter kontrolü
pnpm lint

# Build kontrolü
pnpm build

# TypeScript tip kontrolü
pnpm build:watch
```

## Pull Request Checklist

PR göndermeden önce:

- [ ] Kod lint hatası vermiyor
- [ ] Build başarılı
- [ ] TypeScript tip hataları yok
- [ ] Commit mesajları Conventional Commits formatında
- [ ] README veya dokümantasyon güncellendi (gerekirse)
- [ ] Yeni bağımlılık eklenmedi (veya gerekçesi açıklandı)

## Sorular?

Herhangi bir sorunuz varsa, lütfen bir Issue açın veya mevcut tartışmalara katılın.

Tekrar teşekkürler! 🎉

