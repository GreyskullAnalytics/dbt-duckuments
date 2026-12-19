select o.order_id, o.customer_id, c.country, o.amount, o.ordered_at
from {{ ref('stg_orders') }} o
join {{ ref('stg_customers') }} c using (customer_id)
