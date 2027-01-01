select customer_id, customer_name, country, 'extra' as undocumented_column
from {{ ref('stg_customers') }}
