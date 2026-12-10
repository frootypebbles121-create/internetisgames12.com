# internetisgames12.com

A Roblox game discovery website built with Flask. Game cards link to official Roblox experience pages; this site does not host Roblox gameplay or collect Roblox account credentials.

## Run locally

```bash
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000.

## Deploy on Render

This project includes `render.yaml` for Render Blueprint deployment. Push the project to a GitHub repository, then connect that repository in Render and create the service from the Blueprint. The service uses:

- Build: `pip install -r requirements.txt`
- Start: `gunicorn --bind 0.0.0.0:$PORT app:app`

Render's free web services may sleep after 15 minutes without traffic and can take about a minute to wake. See https://render.com/docs/deploy-flask.

## Custom domain

After deployment, add `internetisgames12.com` in the Render service's Settings → Custom Domains. Then copy the exact DNS records Render displays into the domain registrar's DNS settings and verify the domain. You must own/register the domain first. Render automatically provisions TLS after DNS verification.
