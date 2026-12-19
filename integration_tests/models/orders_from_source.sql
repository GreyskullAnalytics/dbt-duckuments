-- depends_on: {{ ref('raw_orders') }}
select * from {{ source('raw_data', 'orders') }}
