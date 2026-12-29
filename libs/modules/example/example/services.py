from dataclasses import dataclass

from wireup import injectable


@dataclass(frozen=True)
class ItemSummary:
    id: str
    title: str


@injectable
class ExampleService:
    """Reference Wireup-injectable domain service."""

    def list_items(self) -> list[ItemSummary]:
        return [
            ItemSummary(id="1", title="Starter item"),
        ]
