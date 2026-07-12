from django.db import migrations
import urllib.request
import json
import uuid6

def populate_cities(apps, schema_editor):
    Wilaya = apps.get_model('reference', 'Wilaya')
    Commune = apps.get_model('reference', 'Commune')
    
    url = "https://raw.githubusercontent.com/S450R1/algeria-cities-2025/main/json/cities.json"
    
    try:
        response = urllib.request.urlopen(url)
        data = json.loads(response.read().decode('utf-8'))
    except Exception as e:
        print(f"\nWarning: Could not fetch Algeria cities JSON during migration: {e}")
        return

    wilayas_data = data.get('wilayas', [])
    communes_data = data.get('communes', [])
    
    # Track the DB Wilaya objects mapped by their code
    wilaya_map = {}
    
    # 1. Populate Wilayas
    for w_data in wilayas_data:
        code = w_data['wilaya_id']
        name_fr = w_data['wilaya_name_latin']
        name_ar = w_data['wilaya_name_arabic']
        
        wilaya, created = Wilaya.objects.update_or_create(
            code=code,
            defaults={
                'name_fr': name_fr,
                'name_ar': name_ar
            }
        )
        wilaya_map[code] = wilaya

    # 2. Populate Communes
    # Group communes by wilaya to bulk_create or update_or_create
    for c_data in communes_data:
        w_code = c_data['wilaya_id']
        name_fr = c_data['commune_name_latin']
        name_ar = c_data['commune_name_arabic']
        
        wilaya = wilaya_map.get(w_code)
        if not wilaya:
            continue
            
        # We use get_or_create because bulk_create could violate uniqueness if re-run
        # and checking individually is safer for migrations
        Commune.objects.get_or_create(
            wilaya=wilaya,
            name_fr=name_fr,
            defaults={
                'name_ar': name_ar,
                'km_from_chef_lieu': 0
            }
        )

def reverse_populate(apps, schema_editor):
    # Only delete if we want to reverse. We can just leave them or delete them.
    Wilaya = apps.get_model('reference', 'Wilaya')
    # Since wilayas cascade to communes, deleting wilayas deletes communes.
    # However, since some wilayas might have shipments, reversing is risky.
    pass

class Migration(migrations.Migration):

    dependencies = [
        ('reference', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(populate_cities, reverse_populate),
    ]
