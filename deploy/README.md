# Публикация MyDungeon

Для сервера с Linux, systemd, Git, Bash, flock и Docker Compose v2 с поддержкой --wait. Один экземпляр приложения. Caddy занимает 80 и 443 TCP. Домен должен вести на этот сервер. Если на сервере уже есть обратный прокси, сначала согласуйте порты и маршрутизацию. База и приложение не публикуют свои порты.

## Первая установка

У пользователя mydungeon должен быть доступ к Docker и чтению репозитория по SSH. Ограничьте запись в main и создание тегов релизов доверенными разработчиками. Проверьте ключ хоста Git. Администратор создаёт каталог /opt/mydungeon и передаёт его пользователю mydungeon. От его имени выполните команды ниже, подставив адрес и тег опубликованного релиза.

```bash
git clone --branch v0.1.0 "$REPO_URL" /opt/mydungeon
cd /opt/mydungeon
umask 077
cp .env.example .env
chmod 600 .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" .env
nano .env
```

В DOMAIN укажите только имя хоста, в ADMIN_LOGIN и ADMIN_PASSWORD задайте логин и уникальный пароль владельца (например, 32 случайных шестнадцатеричных символа). Данные сохраняются в томе pgdata. Это новая база. Локальный каталог .data не используется.

```bash
export APP_VERSION=$(git rev-parse HEAD)
docker compose -f compose.prod.yaml config --quiet
docker compose -f compose.prod.yaml up -d --build --wait
docker compose -f compose.prod.yaml ps
curl -fsS "https://$(sed -n 's/^DOMAIN=//p' .env)/api/health"
```

После входа в админку удалите ADMIN_LOGIN и ADMIN_PASSWORD из .env и повторите up с тем же APP_VERSION. Они используются только для создания аккаунта. Проверьте регистрацию, вход с телефона и синхронизацию в тестовой комнате. Для будущих ручных вызовов Compose выставляйте APP_VERSION по текущему коммиту.

## Существующий обратный прокси

Если HTTPS обслуживает отдельный контейнер, создайте сеть `docker network create mydungeon_proxy` и подключите к ней прокси. Добавьте в .env строку `EXTERNAL_PROXY=1`. При ручном запуске используйте `docker compose -f compose.prod.yaml -f compose.proxy.yaml` для всех команд. Автообновление само подключит второй файл. В этом режиме собственный Caddy выключен. Для домена приложения направьте запросы на `mydungeon-web:3001`. При пересоздании внешнего прокси подключайте его к этой сети снова.

## Обновление по тегам

Включайте после проверки первой установки. От администратора сервера выполните команды ниже.

```bash
cd /opt/mydungeon
sudo install -m 644 deploy/mydungeon.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now mydungeon.timer
sudo systemctl start mydungeon.service
sudo journalctl -u mydungeon.service -n 40
```

Раз в пять минут проверяется старший тег vX.Y.Z из main. Для публикации после тестов отправьте коммит в main и отдельный тег, например `git push origin main`, `git tag v0.1.1`, `git push origin v0.1.1`. При смене версии создаётся дамп в backups, затем собирается и запускается новый образ. На время перезапуска соединение прервётся. При ошибке сборки или проверки контейнеров скрипт попытается вернуть предыдущий образ. Сохраняйте его на сервере.

Автоотката данных нет. При несовместимых изменениях схемы заранее остановите таймер через `sudo systemctl disable --now mydungeon.timer` и спланируйте миграцию вручную. При сбое проверьте журнал, текущий коммит, состояние контейнеров и дамп перед повторным запуском. Настройте регулярные резервные копии вне сервера и ограничение срока их хранения. Дампы перед обновлением не заменяют регулярные копии.
