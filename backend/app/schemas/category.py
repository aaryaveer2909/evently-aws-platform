from pydantic import BaseModel


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    color_hex: str

    model_config = {"from_attributes": True}
