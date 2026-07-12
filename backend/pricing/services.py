from decimal import Decimal
from typing import Optional, Dict, Any
from .models import PricingGrid, PricingRule, ZoneMember
from reference.models import Commune
from sellers.models import SellerLink

class PricingService:
    @staticmethod
    def calculate_volumetric_weight(length_cm: float, width_cm: float, height_cm: float, divisor: int) -> Decimal:
        if divisor <= 0:
            return Decimal('0')
        return Decimal(str((length_cm * width_cm * height_cm) / divisor))

    @classmethod
    def quote_shipment(
        cls,
        tenant_id: str,
        seller_link: SellerLink,
        commune: Commune,
        delivery_type: str,
        real_weight_kg: Decimal,
        length_cm: Optional[float] = None,
        width_cm: Optional[float] = None,
        height_cm: Optional[float] = None,
        is_fragile: bool = False,
        declared_value: Optional[Decimal] = None
    ) -> Dict[str, Any]:
        """
        Quotes a shipment based on FR-1.3 rules.
        """
        grid = seller_link.pricing_override_grid
        if not grid:
            grid = PricingGrid.tenant_objects.filter(superseded_by__isnull=True).first()
            if not grid:
                raise ValueError("No active pricing grid found")

        zone_member = ZoneMember.objects.filter(
            zone__tenant_id=tenant_id, 
            wilaya=commune.wilaya
        ).first()
        
        if not zone_member:
            raise ValueError(f"Wilaya {commune.wilaya.code} is not mapped to any zone")
            
        zone = zone_member.zone

        rules = PricingRule.objects.filter(grid=grid, zone=zone, delivery_type=delivery_type)

        applicable_rule = None
        billed_weight = real_weight_kg

        for rule in rules.order_by('weight_min_kg'):
            volumetric_weight = Decimal('0')
            if length_cm and width_cm and height_cm:
                volumetric_weight = cls.calculate_volumetric_weight(length_cm, width_cm, height_cm, rule.volumetric_divisor)
            
            rule_billed_weight = max(real_weight_kg, volumetric_weight)
            
            if rule.weight_min_kg <= rule_billed_weight <= rule.weight_max_kg:
                applicable_rule = rule
                billed_weight = rule_billed_weight
                break
                
        if not applicable_rule:
            applicable_rule = rules.order_by('-weight_max_kg').first()
            if not applicable_rule:
                raise ValueError("No applicable pricing rule found for weight")
            
        base_price = applicable_rule.base_price
        
        surcharges = Decimal('0')
        commune_surcharge = Decimal('0')
        if commune.km_from_chef_lieu > applicable_rule.deep_south_threshold_km:
            commune_surcharge = applicable_rule.deep_south_surcharge
        elif commune.km_from_chef_lieu > applicable_rule.commune_distance_threshold_km:
            commune_surcharge = applicable_rule.commune_distance_surcharge
            
        surcharges += commune_surcharge
        
        total = base_price + surcharges
        
        return {
            "base_price": base_price,
            "surcharges": surcharges,
            "commune_surcharge": commune_surcharge,
            "billed_weight": billed_weight,
            "total_fee": total,
            "rto_fee": seller_link.rto_fee_override or Decimal('0'),
            "recovery_fee": seller_link.recovery_override or Decimal('0')
        }
