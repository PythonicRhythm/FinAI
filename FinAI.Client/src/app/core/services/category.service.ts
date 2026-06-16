import { Injectable, inject } from '@angular/core';
import { ApiService } from '../api.service';
import { Category } from '../models/category.models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<Category[]>('categories');
  }

  create(body: { name: string; color?: string }) {
    return this.api.post<Category>('categories', body);
  }

  update(id: string, body: { name?: string; color?: string }) {
    return this.api.put<Category>(`categories/${id}`, body);
  }

  remove(id: string) {
    return this.api.delete<void>(`categories/${id}`);
  }
}
